import test from 'node:test';
import assert from 'node:assert/strict';
import {TUTORIAL_PLACES,createTutorial} from '../js/play-tutorials.js';
import {TUTORIAL_COPY} from '../js/tutorial-pages.js';
import {TutorialPlayback} from '../js/tutorial-playback.js';
import {PLACES} from '../js/places.js';
import {arcadeCopy} from '../js/arcade-copy.js';

test('every How To page has a caption and one continuous playable sequence',()=>{
  const expected=PLACES.filter(p=>p.playable).map(p=>p.id==='art'?'museum':p.id).sort();
  assert.equal(expected.length,32);
  assert.equal(PLACES.at(-1).id,'police');
  assert.deepEqual([...TUTORIAL_PLACES].sort(),expected);
  assert.deepEqual(Object.keys(TUTORIAL_COPY).sort(),[...TUTORIAL_PLACES].sort());
  for(const place of TUTORIAL_PLACES){
    const captions=TUTORIAL_COPY[place];
    const lesson=createTutorial(place);
    const order=lesson.seq.map(op=>op.s).filter((s,i,a)=>i===0||s!==a[i-1]);
    assert.deepEqual(order,captions.map((_,i)=>i),place);
    assert.equal(lesson.total,captions.length,place);
    for(const [page,caption] of captions.entries()){
      const key=place+' page '+(page+1);
      const demo=createTutorial(place);
      const playback=new TutorialPlayback(demo,page);
      assert.ok(caption.trim() && demo.title?.trim(),key);
      assert.doesNotMatch(arcadeCopy(demo.title+' '+caption,place),/단서|금화\s*(?:한|두|세|아홉|\d+)\s*장/,key);
      for(let i=0;!playback.done&&i<300;i++)playback.update(.1);
      assert.ok(playback.done,key);
      assert.equal(demo.step,page,key);
    }
  }
});
