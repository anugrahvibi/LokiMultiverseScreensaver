const assert = require("node:assert/strict")
const vm = require("node:vm")
const fs = require("node:fs")
const path = require("node:path")
const sim = {}
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../Timeline.js"), "utf8"), sim)

function run(values, fps = 30) {
  const state = sim.initialState()
  const events = []
  for (let i=0; i<120*fps; ++i) {
    sim.advance(state, values, 1/fps)
    if (state.age === 0) events.push(i/fps)
    assert.ok(state.pair >= 0 && state.pair+1 < 43)
  }
  return {state, events}
}
const idle = run([0,30,NaN,40])
const hot = run([100,100,100,90])
assert.equal(idle.events.length,3)
assert.equal(hot.events.length,5)
assert.ok(run([0,100,0,40]).events[1] < idle.events[1])
assert.ok(run([0,30,0,90]).events[1] < idle.events[1])
assert.ok(Math.abs(run([100,100,100,90],60).events[2] - hot.events[2]) < .15)
for (const key of ["load","ram","gpu","heat"]) {
  assert.equal(idle.state[key],0)
  assert.ok(hot.state[key] > .99)
}
for (const age of [2.5,3.5,4.5]) assert.ok(sim.collision({age}).flash < .2)
assert.equal(sim.collision({age:2}).merge,1)
assert.equal(sim.collision({age:6}).second,0)
assert.equal(sim.collision({age:10}).second,1)
assert.equal(sim.collision({age:10}).active,false)
assert.equal(sim.power(20,"Discharging",0).warning,true)
assert.equal(sim.power(20,"Charging",0).warning,false)
assert.equal(sim.power(100,"Full",0).dim,0)
assert.notEqual(sim.power(9,"Discharging",0).color,sim.power(10,"Discharging",0).color)
