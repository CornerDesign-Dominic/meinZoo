// Temporary local test grant. Never used with the authoritative cloud game.
import {credit, MONTH} from './game.js';
const codeHash = "57be5dd59b16998e0da0ecc8736b25a756ca50eb4e78dd20f38dba033ef7642f";
const expires = Date.parse('2027-01-16T00:00:00+01:00');
const marker = 'retirement-test-20261230';
export const testGrant = Object.freeze({tokens:1000,cash:100000});
export function testGrantAvailable(zoo, now=Date.now()){
  return now<expires && !zoo?.localTestGrants?.includes(marker);
}
export async function verifyTestCode(code, now=Date.now()){
  if(now>=expires)return false;
  const normalized=String(code).replace(/[\s-]/g,'').toLowerCase();
  if(!/^[a-f0-9]{24}$/.test(normalized))return false;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized));
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')===codeHash;
}
export function applyTestGrant(zoo, now=Date.now()){
  if(!testGrantAvailable(zoo,now))return false;
  zoo.localTestGrants=[...(zoo.localTestGrants??[]),marker];
  zoo.tokens+=testGrant.tokens;
  credit(zoo,testGrant.cash);
  const message='Testguthaben: 1.000 Tiermünzen und 100.000 Zoogeld gutgeschrieben.';
  zoo.log.unshift({message,time:zoo.time});
  zoo.log.length=Math.min(20,zoo.log.length);
  (zoo.diary[Math.max(0,Math.floor(zoo.time/MONTH))]??=[]).push({type:'refund',message,time:zoo.time});
  return true;
}
