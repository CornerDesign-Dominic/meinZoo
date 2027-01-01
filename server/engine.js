import {callableOptions,requirePlayer} from './access.js';
import { isDeepStrictEqual } from 'node:util';
import { repairLegacyTours } from '../tours.js';
import { migrateStands, cashBalance, newGame, resumeZoo, migrateRetiredSpecies, applyHoldingLimits, DAY } from '../game.js';
import { ensureTaskBook, syncTutorialProgress } from '../tutorial.js';
import { collectArchives, schemaVersion } from './firestore-model.js';
import { CommandError, apply, validate } from './actions.js';

export function createPlayerZoo(uid, now=Date.now()) {
  if(!uid)throw new CommandError('unauthenticated');
  const z = newGame(now);
  z.ownerUid=uid;
  z.revision=0;
  ensureTaskBook(z,true);
  return z;
}

// Entry point for an authenticated callable. Never bind request.auth from JSON.
// store.transact must return an isolated snapshot and atomically commit the
// resulting zoo, immutable receipt and archive writes with a revision check.
export function createCommandHandler(store,clock=Date.now) {
  return async request => {
    const uid=request.auth?.uid;
    if(typeof uid!=='string'||!uid)throw new CommandError('unauthenticated');
    const cmd=validate(request.data);
    const now=clock();
    if(!Number.isSafeInteger(now)||now<0)throw new Error('Invalid server clock');
    return store.transact(uid,cmd.requestId,({previous,zoo:z})=>{
      if(previous){
        if(!isDeepStrictEqual(previous.command,cmd))throw new CommandError('already-exists');
        return {reply:previous.reply};
      }
      if(!z || z.ownerUid!==uid || z.zooId!==cmd.zooId)throw new CommandError('permission-denied');
      if(z.revision!==cmd.revision)throw new CommandError('aborted');
      const archives=new Map();
      const stop=collectArchives(z,(path,value)=>archives.set(path,value));
      try {
        const startTokens=z.tokens;
        const refund=migrateRetiredSpecies(z);
        if(z.research?.projects){
          delete z.research.projects;
          applyHoldingLimits(z);
        }
        const serverTime=Math.max(z.updated,now);
        repairLegacyTours(z);
        const standRefund=migrateStands(z);
        const report=resumeZoo(z,serverTime);
        report.support+=refund.construction+refund.research+standRefund;
        report.net+=refund.construction+refund.research+standRefund;
        const before=cashBalance(z),tokens=z.tokens;
        // A state-dependent rejection still checkpoints elapsed time. It
        // cannot be used to reroll births or skip expenses on the next call.
        const accepted=Boolean(apply(z,cmd,serverTime));
        syncTutorialProgress(z);
        if(!Number.isSafeInteger(z.tokens)||z.tokens<0||!Number.isFinite(cashBalance(z)))
          throw new Error('Invalid account balance');
        const reply={schemaVersion,requestId:cmd.requestId,zooId:z.zooId,
          revision:++z.revision,serverTime,simulationTime:z.time,accepted,
          pausedMs:Math.max(0,report.elapsed-DAY),
          report:{...report,tokenDelta:tokens-startTokens},
          actionDelta:{cash:cashBalance(z)-before,tokens:z.tokens-tokens},
          balance:{cash:z.cash,tokens:z.tokens,outstanding:z.outstanding??0}};
        return {zoo:z,archives,command:cmd,reply};
      } finally { stop(); }
    });
  };
}

// Inject onCall and HttpsError from firebase-functions/v2/https at deployment.
export function firebaseEndpoint({onCall,HttpsError},store) {
  const handle=createCommandHandler(store);
  return onCall(callableOptions,async request=>{
    requirePlayer(request,HttpsError);
    try {return await handle(request);}
    catch(error){
      if(error instanceof CommandError)throw new HttpsError(error.code,error.message);
      throw new HttpsError('internal','Spielaktion konnte nicht gespeichert werden.');
    }
  });
}
