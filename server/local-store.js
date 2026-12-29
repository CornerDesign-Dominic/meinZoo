// Reference transaction adapter for integration tests on Node 24, never
// a multi-instance production database. No client can create or seed a zoo.
import { DatabaseSync } from 'node:sqlite';
import { CommandError } from './actions.js';

export class LocalStore {
  #db;
  constructor(file=':memory:') {
    this.#db=new DatabaseSync(file);
    this.#db.exec(`
      PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS zoos(uid TEXT PRIMARY KEY, rev INTEGER NOT NULL, state TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS receipts(uid TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(uid,id));
      CREATE TABLE IF NOT EXISTS archives(path TEXT PRIMARY KEY, body TEXT NOT NULL);
    `);
  }
  seed(z) {
    this.#db.prepare('INSERT INTO zoos VALUES(?,?,?)').run(z.ownerUid,z.revision,JSON.stringify(z));
  }
  load(uid) {
    const row=this.#db.prepare('SELECT state FROM zoos WHERE uid=?').get(uid);
    return row && JSON.parse(row.state);
  }
  archive(path) {
    const row=this.#db.prepare('SELECT body FROM archives WHERE path=?').get(path);
    return row && JSON.parse(row.body);
  }
  transact(uid,id,execute) {
    this.#db.exec('BEGIN IMMEDIATE');
    try {
      const row=this.#db.prepare('SELECT body FROM receipts WHERE uid=? AND id=?').get(uid,id);
      const result=execute(row ? {previous:JSON.parse(row.body)} : {zoo:this.load(uid)});
      const {zoo,archives,command,reply}=result;
      if(!row){
        const update=this.#db.prepare('UPDATE zoos SET state=?,rev=? WHERE uid=? AND rev=?');
        if(update.run(JSON.stringify(zoo),zoo.revision,uid,command.revision).changes!==1)
          throw new CommandError('aborted');
        const insert=this.#db.prepare('INSERT INTO archives VALUES(?,?)');
        for(const [path,value] of archives)insert.run(path,JSON.stringify(value));
        this.#db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(uid,id,JSON.stringify({command,reply}));
      }
      this.#db.exec('COMMIT');
      return reply;
    } catch(error) {
      this.#db.exec('ROLLBACK');
      throw error;
    }
  }
  close(){this.#db.close();}
}
