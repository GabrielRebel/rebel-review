import {test} from 'node:test';
import assert from 'node:assert/strict';
import {latest,getFeed,addVersion,changePacket} from './dist/model.mjs';
test('revision replaces the feed entry and retains the earlier review',()=>{
 const p={id:'a',title:'Night Drive',versions:[]};
 const a=addVersion(p,{id:'a1',added:1});
 a.status='Changes';a.liked=true;a.notes.push({text:'Tighter intro',t:1.2});a.reply='One timestamped note';
 assert.deepEqual(getFeed([p],'Changes'),[p]);
 assert.equal(changePacket(p,a).feedback[0].seconds,1.2);
 const b=addVersion(p,{id:'a2',added:3});
 assert.equal(getFeed([p],'All').length,1);
 assert.equal(latest(p),b);
 assert.equal(a.status,'Superseded');
 assert.equal(a.notes[0].text,'Tighter intro');assert.equal(b.n,2);
 assert.deepEqual(b.notes,[]);assert.equal(b.liked,false);assert.equal(b.status,'Review');
 assert.equal(getFeed([p],'Changes').length,0);
});
test('latest revision returns to the top without inheriting approval',()=>{
 const a={versions:[]},b={versions:[]};
 addVersion(a,{added:1}).status='Approved';addVersion(b,{added:2});
 assert.deepEqual(getFeed([a,b],'Approved'),[a]);addVersion(a,{added:3});
 assert.deepEqual(getFeed([a,b],'Review'),[a,b]);
 assert.equal(a.versions[0].status,'Approved');
});
