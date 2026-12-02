import test from 'node:test';
import assert from 'node:assert/strict';
import { BREAKPOINTS, subIndex, indianAqi, averageWindow, category } from '../.compiled/lib/aqi.js';
import { HOUR, blankValues } from '../.compiled/domain.js';
import { NOW } from './fixtures.mjs';
const rows=(count=24,values={pm2_5:60,pm10:100,nitrogen_dioxide:80})=>Array.from({length:count},(_,i)=>({time:NOW-i*HOUR,values:{...blankValues(),...values}}));
for(const [pollutant,bounds] of Object.entries(BREAKPOINTS)) {
  test(`${pollutant}: all five upper boundaries, zero and severe`,()=>{
    bounds.forEach((concentration,i)=>assert.equal(subIndex(pollutant,concentration,pollutant==='carbon_monoxide'?'mg/m³':'µg/m³').value,[50,100,200,300,400][i]));
    assert.equal(subIndex(pollutant,0).value,0);
    assert.equal(subIndex(pollutant,bounds[4]+1,pollutant==='carbon_monoxide'?'mg/m³':'µg/m³').severe,true);
  });
}
test('published lower breakpoints interpolate to category starts',()=>{assert.equal(subIndex('pm2_5',31).value,51);assert.equal(subIndex('pm10',101).value,101);assert.equal(subIndex('sulphur_dioxide',381).value,201);assert.equal(subIndex('carbon_monoxide',1100).value,51);});
test('CO units and pollutant mg conversion are equivalent',()=>{assert.deepEqual(subIndex('carbon_monoxide',1500),subIndex('carbon_monoxide',1.5,'mg/m³'));assert.deepEqual(subIndex('pm2_5',0.06,'mg/m³'),subIndex('pm2_5',60));});
test('invalid concentrations never produce AQI',()=>{for(const v of [-1,NaN,Infinity,null,undefined,'42'])assert.equal(subIndex('pm2_5',v),null);});
test('fractional averages follow documented table precision',()=>{assert.equal(subIndex('pm2_5',30.49).value,50);assert.equal(subIndex('pm2_5',30.51).value,51);});
test('three qualifying pollutants including PM yield max subindex',()=>{const r=indianAqi(rows(24,{pm2_5:90,pm10:100,nitrogen_dioxide:80}),NOW);assert.equal(r.value,200);assert.equal(r.dominant,'pm2_5');});
test('15 samples fail, 16 samples satisfy 24-hour coverage',()=>{assert.equal(indianAqi(rows(15),NOW).eligible,false);assert.equal(indianAqi(rows(16),NOW).eligible,true);});
test('two pollutants or no particulate cannot establish overall AQI',()=>{assert.equal(indianAqi(rows(24,{pm2_5:30,pm10:50}),NOW).eligible,false);assert.equal(indianAqi(rows(24,{nitrogen_dioxide:20,sulphur_dioxide:10,ozone:30}),NOW).eligible,false);});
test('instantaneous, duplicate, old and future samples do not inflate coverage',()=>{const one=rows(1);assert.equal(indianAqi(Array(24).fill(one[0]),NOW).eligible,false);assert.equal(indianAqi(rows(24).map(r=>({...r,time:r.time-24*HOUR})),NOW).eligible,false);assert.equal(indianAqi(rows(24).map(r=>({...r,time:r.time+25*HOUR})),NOW).eligible,false);});
test('CO averages only eight hours with additional daily completeness',()=>{const r=rows(24,{pm2_5:30,pm10:50,carbon_monoxide:1000});r.slice(8).forEach(v=>v.values.carbon_monoxide=9000);assert.equal(indianAqi(r,NOW).indices.carbon_monoxide.value,50);r[0].values.carbon_monoxide=null;assert.equal(indianAqi(r,NOW).indices.carbon_monoxide,undefined);});
test('high ozone requiring one-hour methodology is excluded',()=>{const r=indianAqi(rows(24,{pm2_5:30,pm10:50,nitrogen_dioxide:20,ozone:300}),NOW);assert.equal(r.indices.ozone,undefined);assert.equal(r.value,50);});
test('severe overall is explicit without a fabricated numeric endpoint',()=>{const r=indianAqi(rows(24,{pm2_5:400,pm10:50,nitrogen_dioxide:20}),NOW);assert.equal(r.eligible,true);assert.equal(r.severe,true);assert.equal(r.value,null);});
test('average ignores nulls, includes zero and excludes exact lower window boundary',()=>{const r=rows(24,{pm2_5:0});r.push({time:NOW-24*HOUR,values:{...blankValues(),pm2_5:500}});assert.equal(averageWindow(r,'pm2_5',NOW,24,16),0);});
test('category boundaries stay distinct across standards',()=>{assert.equal(category(150,'US').label,'Unhealthy for sensitive groups');assert.equal(category(150,'IN').label,'Moderately Polluted');assert.equal(category(50,'IN').label,'Good');assert.equal(category(51,'IN').label,'Satisfactory');assert.equal(category(null).label,'Unavailable');assert.equal(category(600).label,'Hazardous');});
