import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
export function sqliteStore(dir){
 mkdirSync(dir,{recursive:true,mode:0o700});const file=join(dir,'lift.sqlite'),db=new DatabaseSync(file);chmodSync(file,0o600);db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), rev INTEGER, change_id TEXT, data TEXT); INSERT OR IGNORE INTO state VALUES(1,0,NULL,NULL); CREATE TABLE IF NOT EXISTS notification (id INTEGER PRIMARY KEY CHECK(id=1), rev INTEGER, data TEXT); INSERT OR IGNORE INTO notification VALUES(1,0,NULL);');
 const read=()=>db.prepare('SELECT rev,change_id,data FROM state WHERE id=1').get();
 const stateDb={get:async()=>{const r=read();return {rev:r.rev,changeId:r.change_id,data:r.data===null?null:JSON.parse(r.data)}},cas:async(rev,id,data)=>Number(db.prepare('UPDATE state SET rev=rev+1,change_id=?,data=? WHERE id=1 AND rev=?').run(id,JSON.stringify(data),rev).changes)===1};
 const readNotify=()=>db.prepare('SELECT rev,data FROM notification WHERE id=1').get();
 const notifyDb={get:async()=>{const r=readNotify();return r.data===null?null:JSON.parse(r.data)},change:async fn=>{for(let i=0;i<5;i++){const r=readNotify(),cur=r.data===null?null:JSON.parse(r.data),next=fn(cur);if(next===undefined)return {ok:false,data:cur};if(Number(db.prepare('UPDATE notification SET rev=rev+1,data=? WHERE id=1 AND rev=?').run(JSON.stringify(next),r.rev).changes)===1)return {ok:true,data:next}}throw Error('Notification state changed')}};
 return {stateDb,notifyDb,close:()=>db.close()};
}
