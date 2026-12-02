export const NOW=Date.UTC(2026,11,2,10);
export function payload(now=NOW,overrides={}) {
  const fields=['us_aqi','pm2_5','pm10','nitrogen_dioxide','sulphur_dioxide','ozone','carbon_monoxide'];
  const values={us_aqi:78,pm2_5:45,pm10:80,nitrogen_dioxide:20,sulphur_dioxide:12,ozone:40,carbon_monoxide:600,...overrides};
  const time=Array.from({length:144},(_,i)=>(now+(i-24)*3600000)/1000);
  const units=Object.fromEntries(fields.map(k=>[k,k==='us_aqi'?'USAQI':'μg/m³']));
  return {current:{time:now/1000,...values},current_units:{time:'unixtime',...units},hourly:{time,...Object.fromEntries(fields.map(k=>[k,time.map(()=>values[k])]))},hourly_units:{time:'unixtime',...units}};
}
