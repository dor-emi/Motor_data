const icons = {
  logo:'<path d="M4 17 9 6h4l-5 11H4Zm8 0 5-11h3l-5 11h-3Z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  factory:'<path d="M3 21V9l6 3V9l6 3V5h4l2 16H3Z"/><path d="M7 17h1m4 0h1m4 0h1"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  tag:'<path d="M3 5v6l10 10 8-8L11 3H5a2 2 0 0 0-2 2Z"/><circle cx="7.5" cy="7.5" r="1"/>',
  database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  arrow:'<path d="M7 17 17 7M7 7h10v10"/>',
  down:'<path d="m7 7 10 10M7 17h10V7"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  bars:'<path d="M3 3v18h18M8 16v-4m5 4V7m5 9v-7"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11"/>',
  bike:'<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="m5.5 17.5 4-7h5l4 7m-7-5 2.5 5H10m5-10h2l1 3"/>',
  car:'<path d="m5 10 2-5h10l2 5M5 17v2m14-2v2M3 17v-5l2-2h14l2 2v5H3Zm4-3h1m8 0h1"/>',
  truck:'<path d="M3 5h12v12H3zm12 5h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  total:'<path d="M5 5h14M5 12h14M5 19h14"/><circle cx="9" cy="5" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/><circle cx="11" cy="19" r="1.5" fill="currentColor"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  compare:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
  bookmark:'<path d="M6 4h12v16l-6-4-6 4z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.5 15A8.9 8.9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
};

const tabs = {
  industry:['Industry overview','grid','Compare registration and production trends across India’s vehicle segments.'],
  company:['Company view','factory','Compare vehicle registrations by manufacturer, month, quarter or year.'],
  category:['Category view','tag','Compare reported vehicle categories and their share of registrations.'],
  group:['Category groups','layers','Compare broad vehicle segments and drill into the classes they contain.']
};
const chartColors = ['#649dfe','#9caad1','#80b79e','#d7ac76','#ae9dcf','#839098','#d590a7'];
const MAX_COMPARE = 6;
const metrics = {units:'Volume',share:'Market share',yoy:'YoY growth'};
const yearRanges = [[3,'Last 3 years'],[5,'Last 5 years'],[10,'Last 10 years'],[99,'All available years']];
const categoryRanges = yearRanges.filter(([value])=>value!==99);
const datasetOrder = ['annual','registrations','annualSegments','segments','production'];
const groupColors = Object.fromEntries(['Two-wheelers','Passenger vehicles','Three-wheelers','Commercial vehicles','Tractors','Other vehicles','Construction equipment'].map((name,i)=>[name,chartColors[i]]));
const groupIcons = {'Two-wheelers':'bike','Passenger vehicles':'car','Three-wheelers':'car','Commercial vehicles':'truck','Tractors':'truck'};
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const app = document.querySelector('#app');
const dialog = document.querySelector('#source-dialog');
const detail = document.querySelector('#vehicle-dialog');
const format = new Intl.NumberFormat('en-IN');
const number = value => value == null ? '—' : format.format(value);
const compact = value => value == null ? '—' : value >= 1000000 ? (value/1000000).toFixed(value%1000000===0?0:2)+'M' : value >= 1000 ? (value/1000).toFixed(value%1000===0?0:1)+'K' : String(value);
const percent = value => value == null ? '—' : value.toFixed(1)+'%';
const signed = value => value == null ? '—' : (value>0?'+':'')+percent(value);
const escape = value => String(value).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
const title = (text,sub='') => '<div><h2>'+escape(text)+'</h2>'+(sub?'<p>'+escape(sub)+'</p>':'')+'</div>';
const options = (values,selected) => values.map(([value,label])=>'<option value="'+escape(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+escape(label)+'</option>').join('');
const select = (key,label,values) => '<select data-control="'+key+'" aria-label="'+label+'">'+options(values,state[key])+'</select>';
const field = (label,contents) => '<label class="field">'+label+contents+'</label>';
const check = (key,label) => '<label class="check"><input data-control="'+key+'" type="checkbox" '+(state[key]?'checked':'')+'>'+label+'</label>';
const sum = values => values.reduce((total,value)=>total+value,0);
const state = {
  page:'explorer',view:'industry',dataset:'annual',year:0,range:10,period:'annual',top:10,
  query:'',min:0,listed:false,units:true,share:true,yoy:true,display:'chart',
  group:'',compare:[],sort:'',direction:-1,compareQuery:'',compareMetric:'units',
  compareSort:'annual',compareDirection:-1
};
let datasets;
let model;
let toastTimeout;

function isCategoryMatrix(){
  return Boolean(model?.data.byGroup)&&state.page==='explorer';
}

function readPreference(key, fallback){
  try { return JSON.parse(localStorage.getItem('motor-index-'+key)) ?? fallback; }
  catch { return fallback; }
}

function savePreference(key, value){
  try { localStorage.setItem('motor-index-'+key,JSON.stringify(value)); }
  catch { /* Preferences stay available for the current session. */ }
}

let theme = readPreference('theme','dark')==='light' ? 'light' : 'dark';
const saved = readPreference('watchlist',[]);
let watchlist = Array.isArray(saved) ? saved.filter(item=>typeof item?.name==='string'&&datasetOrder.includes(item.dataset)) : [];
document.documentElement.dataset.theme=theme;

function scope(){
  const {dataset,view,group,makerGroup,breakdown}=state;
  return {dataset,view,group,makerGroup,breakdown};
}

function watchKey(item){
  return JSON.stringify([item.dataset,item.view,item.group,item.makerGroup,item.breakdown,item.name]);
}

function watched(row){
  const key=watchKey({...scope(),name:row.name});
  return watchlist.some(item=>watchKey(item)===key);
}

function makePeriods(data) {
  const years = displayYears(data).filter(year=>year<=state.year).slice(-Number(state.range));
  if (state.period === 'annual' || !data.months) {
    return years.map(year=>({year,label:(data.months||data.calendar)?String(year)+(data.months?.[data.years.indexOf(year)].length<12?'*':''):'FY '+String(year-1).slice(2)+'–'+String(year).slice(2), months:null}));
  }
  const width = state.period === 'monthly' ? 1 : 3;
  return Array.from({length:12/width},(_,index)=>({
    year:state.year,
    label:width===1?monthNames[index]:'Q'+(index+1),
    months:Array.from({length:width},(_,month)=>index*width+month+1)
  }));
}

function displayYears(data){
  return data.displayFromYear ? data.years.filter(year=>year>=data.displayFromYear) : data.years;
}

function datasetOptions(){
  return datasetOrder.filter(key=>datasets[key]).map(key=>[key,datasets[key].label]);
}

function categoryOptions(data){
  return [['category','Vehicle category'],['fuel','Fuel type'],['standard','Emission standard']]
    .filter(([key])=>data.dimensions[key]);
}

function coverageLabel(data){
  const years=displayYears(data);
  if(data.months) return monthNames[data.months[0][0]-1]+' '+years[0]+'–'+monthNames[data.months.at(-1).at(-1)-1]+' '+years.at(-1);
  if(data.calendar) return years[0]+'–'+years.at(-1);
  return 'FY '+(years[0]-1)+'–'+String(years[0]).slice(2)+' to '+(years.at(-1)-1)+'–'+String(years.at(-1)).slice(2);
}

function valuesFor(data, row, period) {
  const index = data.years.indexOf(period.year);
  if (index<0) return null;
  if (!data.months) return row.values[index] ?? null;
  const available = data.months[index];
  const months = period.months || available;
  if (!months.length || months.some(month=>!available.includes(month))) return null;
  return sum(months.map(month=>row.values[index*12+month-1]||0));
}

function previousPeriod(data, period) {
  const previousYear = period.year-1;
  const months = period.months || (data.months ? data.months[data.years.indexOf(period.year)] : null);
  return {year:previousYear,months};
}

function getModel() {
  const data = datasets[state.dataset];
  const periods = makePeriods(data);
  const dimension = state.view==='industry'?'group':state.view==='category'?state.breakdown:state.view;
  const baseRows = data.byGroup?.[state.makerGroup] || data.dimensions[dimension] || [];
  const rows = (state.view==='group' && state.group ? data.dimensions.class.filter(row=>row.group===state.group) : baseRows);
  const segmentTotal=data.segmentTotals?.[state.makerGroup];
  const marketTotals=state.group?null:data.marketTotals;
  const totalsFor = period => {
    if(segmentTotal) return segmentTotal.current[data.years.indexOf(period.year)] ?? null;
    if(marketTotals) return marketTotals[data.years.indexOf(period.year)] ?? null;
    const values = rows.map(row=>valuesFor(data,row,period)).filter(value=>value!=null);
    return values.length ? sum(values) : null;
  };
  const totals = periods.map(totalsFor);
  const comparePeriods = periods.map(period=>previousPeriod(data,period));
  const priorTotals = segmentTotal ? periods.map(period=>segmentTotal.prior[data.years.indexOf(period.year)]) : comparePeriods.map(totalsFor);
  const growth = (value,prior) => value==null || !prior ? null : (value/prior-1)*100;
  const annual = {year:state.year,months:null};
  const annualTotal = totalsFor(annual);
  const yearMonths = data.months?.[data.years.indexOf(state.year)];
  const isPartial = yearMonths && yearMonths.length<12;
  const annualLabel = (data.months||data.calendar) ? (isPartial ? monthNames[yearMonths[0]-1]+'–'+monthNames[yearMonths.at(-1)-1]+' '+state.year : String(state.year)) : 'FY '+(state.year-1)+'–'+String(state.year).slice(2);
  const allRows = rows.map(row=>{
    const values=periods.map(period=>valuesFor(data,row,period));
    const previous=row.prior ? periods.map(period=>row.prior[data.years.indexOf(period.year)]) : comparePeriods.map(period=>valuesFor(data,row,period));
    const yearTotal = valuesFor(data,row,annual);
    return {...row, values, annual:yearTotal, annualShare:yearTotal==null||!annualTotal?null:100*yearTotal/annualTotal,
      annualYoY:growth(yearTotal,row.prior ? row.prior[data.years.indexOf(state.year)] : valuesFor(data,row,previousPeriod(data,annual))),
      shares:values.map((value,i)=>value==null||!totals[i]?null:100*value/totals[i]), growth:values.map((value,i)=>growth(value,previous[i]))};
  }).sort((a,b)=>(b.annual||0)-(a.annual||0)||a.name.localeCompare(b.name));
  const filtered = allRows.filter(row=>row.name.toLowerCase().includes(state.query.trim().toLowerCase())&&(!state.listed||row.listed)&&(row.annual||0)>=state.min);
  const sortValue = row=>state.sort==='name'?row.name:state.sort.startsWith('period-')?row.values[Number(state.sort.slice(7))]:row.annual;
  if (state.sort) filtered.sort((a,b)=>{
    const av=sortValue(a),bv=sortValue(b);
    if(av==null||bv==null) return av==null?(bv==null?0:1):-1;
    return state.direction*(typeof av==='string'?av.localeCompare(bv):av-bv);
  });
  return {data,periods,totals,priorTotals,yoys:totals.map((v,i)=>growth(v,priorTotals[i])),annualTotal,annualLabel,isPartial,
    annualYoY:growth(annualTotal,segmentTotal ? segmentTotal.prior[data.years.indexOf(state.year)] : totalsFor(previousPeriod(data,annual))),allRows,filtered,
    visible:state.top ? filtered.slice(0,Number(state.top)) : filtered,
    compared:allRows.filter(row=>state.compare.includes(row.name))};
}

function badge(change) {
  if(change==null) return '<span>Prior year unavailable</span>';
  return '<span class="change '+(change<0?'negative':'')+'">'+icon(change<0?'down':'arrow')+signed(change)+'</span><span>vs same period prior year</span>';
}

function cards() {
  const {allRows,annualTotal,annualYoY,annualLabel,data} = model;
  const entries = [{name:state.view==='industry'?'Total '+data.noun:'Total volume',annual:annualTotal,annualYoY,icon:'total',color:chartColors[0]},...allRows.slice(0,3).map((row,index)=>({...row,icon:groupIcons[row.name] || (state.view==='company'?'factory':'layers'),color:groupColors[row.name]||chartColors[index+1]}))];
  return '<section class="cards" aria-label="'+escape(annualLabel)+' summary">'+entries.map((item,index)=>'<article class="card '+(!index?'featured':'')+'" style="--tint:'+item.color+'"><div class="card-top"><span title="'+escape(item.name)+'">'+escape(item.name)+'</span><span class="card-icon">'+icon(item.icon)+'</span></div><div class="card-value" title="'+number(item.annual)+'">'+compact(item.annual)+'</div><div class="card-bottom">'+badge(item.annualYoY)+'</div></article>').join('')+'</section>';
}

function chart(compared=model.compared, metric='units') {
  const {periods,totals,yoys,data} = model;
  const valueKey = {units:'values',share:'shares',yoy:'growth'}[metric];
  const point = {units:number,share:percent,yoy:signed}[metric];
  const axisLabel = metric==='units'?compact:percent;
  const series = compared.length
    ? compared.map((row,index)=>({label:row.name,values:row[valueKey],color:chartColors[index],growth:row.growth}))
    : [{label:data.noun[0].toUpperCase()+data.noun.slice(1),values:totals,color:chartColors[0],growth:yoys}];
  const values = series.flatMap(item=>item.values).filter(value=>value!=null);
  if(!values.length) return '<p class="empty">There are no observations for this metric in the selected periods.</p>';
  const min=Math.min(0,...values);
  const max=Math.max(0,...values);
  const base=10**Math.floor(Math.log10(Math.max(max-min,1)/4));
  const step=Math.ceil(Math.max(max-min,1)/4/base)*base;
  const low=Math.floor(min/step)*step;
  const divisions=Math.max(1,Math.ceil((max-low)/step));
  const height=divisions*step;
  const last=periods.length-1;
  const ticks=Array.from({length:divisions+1},(_,index)=>axisLabel(low+step*(divisions-index)));
  const legend='<div class="chart-legend-list">'+series.map(item=>'<span class="chart-legend"><i class="dot" style="background:'+item.color+'"></i>'+escape(item.label)+'</span>').join('')+'</div>';
  const bars = periods.map((period,i)=>'<div class="bar-slot">'+series.map(item=>{
    const value=item.values[i];
    if (value==null) return '';
    const tooltip=period.label+' · '+point(value)+(metric!=='units'||item.growth[i]==null?'':' · '+signed(item.growth[i])+' YoY');
    const growthLabel=!compared.length && item.growth[i]!=null && periods.length<=8 ? '<span aria-hidden="true" class="bar-growth '+growthClass(item.growth[i])+'">'+signed(item.growth[i])+'</span>' : '';
    const barHeight=Math.max(0.6,100*Math.abs(value)/height);
    const offset=100*(Math.min(0,value)-low)/height;
    return '<button class="bar '+(compared.length?'colored':i===last?'latest':'')+(value<0?' downward':'')+'" style="--height:'+barHeight+'%;--offset:'+offset+'%;--color:'+item.color+'" aria-label="'+escape(item.label+' '+tooltip)+'">'+growthLabel+'<span class="bar-tooltip" aria-hidden="true">'+escape(tooltip)+'</span></button>';
  }).join('')+'</div>').join('');
  return '<div class="panel-body">'+legend+'<div class="plot" aria-label="'+metrics[metric]+' by period"><div class="axis">'+ticks.map(tick=>'<span>'+tick+'</span>').join('')+'</div><div class="plot-area"><div class="gridlines">'+ticks.map(()=>'<i></i>').join('')+'</div><i class="plot-baseline" style="bottom:'+(-100*low/height)+'%"></i>'+bars+'</div><div></div><div class="period-axis">'+periods.map((p,i)=>'<span class="'+(i===last?'latest':i%2&&periods.length>6?'mobile-skip':'')+'">'+escape(p.label)+'</span>').join('')+'</div></div></div>';
}

function trendTable(){
  const {periods,compared,totals,yoys,data}=model;
  const series=compared.length?compared.map(row=>({name:row.name,values:row.values,yoy:row.growth})):[{name:'Total '+data.noun,values:totals,yoy:yoys}];
  return '<div class="table-scroll detail-gap"><table><thead><tr><th scope="col">Period</th>'+series.map(row=>'<th scope="col">'+escape(row.name)+'</th>').join('')+'</tr></thead><tbody>'+periods.map((period,i)=>'<tr><td>'+escape(period.label)+'</td>'+series.map(row=>'<td>'+number(row.values[i])+'<span class="cell-sub '+(row.yoy[i]<0?'negative-text':'positive-text')+'">'+signed(row.yoy[i])+'</span></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function mix(){
  const {allRows,annualTotal,annualLabel}=model;
  const entries=allRows.filter(row=>row.annual>0).slice(0,5);
  const tail=annualTotal-sum(entries.map(row=>row.annual));
  if(tail>0) entries.push({name:'Remaining '+(state.view==='company'?'makers':'categories'),annual:tail,tail:true});
  let stop=0;
  const palette=entries.map((row,i)=>{
    row.ringColor=groupColors[row.name]||chartColors[i];
    const start=stop;
    stop+=100*row.annual/annualTotal;
    return row.ringColor+' '+start+'% '+stop.toFixed(6)+'%';
  });
  const totalText = state.view==='company'?'Maker mix':'Market mix';
  return '<section class="panel mix"><div class="panel-head">'+title(totalText,'Share of total volume · '+annualLabel)+'</div><div class="panel-body"><div class="donut" style="--ring:'+(palette.length?'conic-gradient('+palette.join(',')+')':'#252e26')+'" role="img" aria-label="'+escape(totalText+' for '+annualLabel)+'"><div class="donut-center"><strong>'+compact(annualTotal)+'</strong><small>total units</small></div></div><div class="mix-list">'+entries.map((row,i)=>(row.tail?'<div':'<button type="button" data-action="compare" data-index="'+allRows.indexOf(row)+'" aria-pressed="'+state.compare.includes(row.name)+'"')+' class="mix-row"><i class="dot" style="background:'+row.ringColor+'"></i><span>'+escape(row.name)+'</span><b>'+percent(100*row.annual/annualTotal)+'</b>'+(row.tail?'</div>':'</button>')).join('')+'</div></div></section>';
}

function growthClass(value){return value==null?'':value<0?'negative-text':'positive-text';}
function sortHead(key,label){
  const active=state.sort===key;
  return '<th scope="col"'+(active?' aria-sort="'+(state.direction===1?'ascending':'descending')+'"':'')+'><button data-action="sort" data-key="'+key+'">'+escape(label)+' '+(active?(state.direction===1?'↑':'↓'):'↕')+'</button></th>';
}
function mainTable(){
  const {periods,visible,filtered,allRows,data,annualLabel}=model;
  const matrix=isCategoryMatrix();
  const overview=state.view==='industry';
  const rowName = state.view==='company'?'Manufacturer':state.view==='category'?categoryOptions(data).find(([key])=>key===state.breakdown)?.[1]||'Vehicle category':state.group?'Vehicle class':'Vehicle segment';
  const headings = overview ? sortHead('annual','Volume')+'<th scope="col">Market share</th><th scope="col">YoY growth</th><th scope="col">Compare</th>' : periods.map((p,i)=>sortHead('period-'+i,p.label)).join('')+(matrix?'':sortHead('annual','Year total'))+'<th scope="col">Compare</th>';
  const compareButton=(row,index)=>'<button class="button compare-button" data-action="compare" data-index="'+index+'" aria-pressed="'+state.compare.includes(row.name)+'" aria-label="Compare '+escape(row.name)+'">'+icon(state.compare.includes(row.name)?'bars':'compare')+'</button>';
  return '<section class="panel table-panel'+(matrix?' share-matrix':'')+'">'+(matrix?'':'<div class="panel-head">'+title(overview?'Segment performance':rowName+' comparison',overview?'Volume, market share and year-on-year growth · '+annualLabel:'Select up to '+MAX_COMPARE+' rows to compare.')+'<div class="controls">'+(overview?'<button class="button" data-action="nav" data-key="group" '+(!data.dimensions.class?'hidden':'')+'>Explore groups '+icon('chevron')+'</button>':'<button class="button" data-action="reset-sort">Reset sort</button>')+'</div></div>')+
    (visible.length?'<div class="table-scroll"><table><thead><tr>'+sortHead('name',rowName)+headings+'</tr></thead><tbody>'+visible.map((row,i)=>{
      const index=allRows.indexOf(row);
      const label=(groupColors[row.name]?'<i class="dot" style="background:'+groupColors[row.name]+'"></i>':'')+escape(row.name);
      const canDrill=(overview||state.view==='group')&&!state.group&&data.dimensions.class?.some(item=>item.group===row.name);
      const first='<button class="row-label" data-action="'+(canDrill?'drill':'detail')+'" data-index="'+index+'">'+label+icon('chevron')+'</button>';
      const cells=overview?'<td>'+number(row.annual)+'</td><td>'+percent(row.annualShare)+'</td><td class="'+growthClass(row.annualYoY)+'">'+signed(row.annualYoY)+'</td>':
        row.values.map((value,j)=>{
          if(matrix){
            const explanation=value==null?'Maker figure unavailable':number(value)+' maker registrations ÷ '+number(model.totals[j])+' category registrations';
            return '<td title="'+escape(explanation)+'">'+(state.share?'<span class="share-value">'+percent(row.shares[j])+'</span>':'')+
              (state.units?'<span class="'+(state.share?'cell-sub':'')+'">'+number(value)+(state.share&&value!=null?' units':'')+'</span>':'')+
              (state.yoy?'<span class="'+(state.share||state.units?'cell-sub ':'')+growthClass(row.growth[j])+'">'+signed(row.growth[j])+(row.growth[j]==null?'':' YoY')+'</span>':'')+'</td>';
          }
          return '<td>'+(state.units?number(value):'')+(state.share?'<span class="cell-sub">'+percent(row.shares[j])+' share</span>':'')+(state.yoy?'<span class="cell-sub '+growthClass(row.growth[j])+'">'+signed(row.growth[j])+' YoY</span>':'')+'</td>';
        }).join('')+(matrix?'':'<td>'+number(row.annual)+'</td>');
      return '<tr><td>'+first+'</td>'+cells+'<td>'+compareButton(row,index)+'</td></tr>';
    }).join('')+'</tbody></table></div>':'<div class="empty">No rows match the current filters.</div>')+
    '<div class="table-foot"><span>Showing '+number(visible.length)+' of '+number(filtered.length)+' rows</span>'+(filtered.length>visible.length?'<button class="link-button" data-action="export" data-key="all">Download all filtered rows</button>':'')+'</div></section>';
}

function yearOptions(data){
  return displayYears(data).slice().reverse().map(year=>{
    if(data.calendar) return [year,String(year)];
    if(!data.months) return [year,'FY '+(year-1)+'–'+String(year).slice(2)];
    const months=data.months[data.years.indexOf(year)];
    return [year,String(year)+(months.length<12?' · '+monthNames[months[0]-1]+'–'+monthNames[months.at(-1)-1]:'')];
  });
}
function periodControls(){
  const data=model.data;
  const selector=[];
  if(state.view==='company') {
    if(data.byGroup) selector.push(field('Vehicle segment',select('makerGroup','Manufacturer vehicle segment',Object.keys(data.byGroup).map(name=>[name,name]))));
    if(data.months) selector.push(field('Frequency',select('period','Frequency',[['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annual']])));
    selector.push(field('Search manufacturers','<input data-control="query" type="search" placeholder="Search manufacturers" value="'+escape(state.query)+'">'));
    selector.push(field('Minimum year units','<input data-control="min" type="number" min="0" value="'+state.min+'">'));
    selector.push(check('listed','Listed makers'));
  }
  if(state.view==='category' && (data.months&&datasets.segments||data.leadersOnly&&datasets.annualSegments)) selector.push('<button class="button" data-action="maker-segments">'+icon('factory')+'Makers by segment</button>');
  if(state.view==='category' && categoryOptions(data).length>1) selector.push(field('Breakdown',select('breakdown','Breakdown',categoryOptions(data))));
  if(state.view==='group' && data.dimensions.class) selector.push(field('Vehicle segment',select('group','Vehicle segment',[['','All segments'],...data.dimensions.group.map(row=>[row.name,row.name])])));
  if(state.view!=='industry'){
    selector.push(field('Rows',select('top','Number of rows',[[10,'Top 10'],[25,'Top 25'],[50,'Top 50'],[100,'Top 100'],[0,'All rows']])));
    selector.push(check('units','Units'),check('share','Market share'),check('yoy','YoY growth'));
  }
  return selector.length?'<div class="panel filter-panel">'+selector.join('')+'</div>':'';
}

function comparisonChips(){
  return '<div class="compare-list">'+model.compared.map(row=>'<button class="compare-chip" data-action="compare" data-index="'+model.allRows.indexOf(row)+'" aria-label="Remove '+escape(row.name)+' from comparison">'+escape(row.name)+icon('close')+'</button>').join('')+
    (model.compared.length?'<button class="link-button" data-action="clear">Clear all</button>':'')+'</div>';
}

function renderCompare(){
  const {data,allRows,compared,annualLabel}=model;
  const query=state.compareQuery.trim().toLowerCase();
  const suggestions=allRows.filter(row=>row.name.toLowerCase().includes(query)&&!state.compare.includes(row.name)).slice(0,query?8:5);
  const filters=[
    field('Dataset',select('dataset','Dataset',datasetOptions())),
    field('Compare by',select('view','Compare by',Object.keys(tabs).filter(key=>!data.byGroup||key==='company').filter(key=>key!=='company'||data.dimensions.company||data.byGroup).map(key=>[key,tabs[key][0]]))),
    field('Reporting year',select('year','Reporting year',yearOptions(data)))
  ];
  if(data.byGroup) filters.push(field('Vehicle segment',select('makerGroup','Manufacturer vehicle segment',Object.keys(data.byGroup).map(name=>[name,name]))));
  if(data.months&&state.view==='company') filters.push(field('Frequency',select('period','Frequency',[['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annual']])));
  if(state.view==='category'&&categoryOptions(data).length>1) filters.push(field('Breakdown',select('breakdown','Breakdown',categoryOptions(data))));
  if(data.dimensions.class&&state.view==='group') filters.push(field('Vehicle segment',select('group','Vehicle segment',[['','All segments'],...data.dimensions.group.map(row=>[row.name,row.name])])));
  if(state.period==='annual') filters.push(field('Year range',select('range','Year range',yearRanges)));
  const limitedMakers=data.leadersOnly&&state.view==='company';
  const picker='<section class="panel compare-picker"><div class="panel-head">'+title('Add to comparison',limitedMakers?'Manufacturer figures are available for the published top five per year.':'Compare up to '+MAX_COMPARE+' entries from the same dataset.')+'<span class="pill">'+compared.length+' / '+MAX_COMPARE+' selected</span></div><div class="panel-body">'+
    '<label class="search-field">'+icon('search')+'<input data-control="compareQuery" type="search" aria-label="Search comparison entries" placeholder="Search '+(state.view==='company'?'manufacturers':'vehicle categories or segments')+'" value="'+escape(state.compareQuery)+'"></label>'+comparisonChips()+
    '<div class="suggestions" aria-label="Matching entries">'+(suggestions.length?suggestions.map(row=>'<button class="button suggestion" data-action="compare" data-index="'+allRows.indexOf(row)+'" aria-label="Add '+escape(row.name)+' to comparison"><span>'+escape(row.name)+'</span><span aria-hidden="true">+</span></button>').join(''):'<p>No more matches for this search.</p>')+'</div></div></section>';
  return '<div class="hero compact-hero"><div><h1>Compare vehicles</h1><p>Put manufacturers and segments side by side by volume, market share, or year-on-year growth.</p></div><button class="button primary" data-action="export" '+(compared.length?'':'disabled')+'>'+icon('download')+'Export comparison</button></div>'+
    '<div class="panel filter-panel">'+filters.join('')+'</div>'+picker+
    (compared.length?'<section class="panel compare-trend"><div class="panel-head">'+title('Comparison trend',annualLabel+' · '+data.source)+select('compareMetric','Chart metric',Object.entries(metrics))+'</div>'+chart(compared,state.compareMetric)+'</section>'+compareTable():'');
}

function compareTable(){
  const cols=[['name','Name'],['annual','Volume'],['annualShare','Market share'],['annualYoY','YoY growth']];
  const {compareSort,compareDirection}=state;
  const ordered=model.compared.slice().sort((a,b)=>{
    const av=a[compareSort],bv=b[compareSort];
    if(av==null||bv==null) return Number(av==null)-Number(bv==null);
    return compareDirection*(typeof av==='string'?av.localeCompare(bv):av-bv);
  });
  const heading=cols.map(([key,label])=>'<th scope="col"'+(key===compareSort?' aria-sort="'+(compareDirection===1?'ascending':'descending')+'"':'')+'><button data-action="compare-sort" data-key="'+key+'">'+label+' '+(key===compareSort?(compareDirection===1?'↑':'↓'):'↕')+'</button></th>').join('');
  return '<section class="panel table-panel"><div class="panel-head">'+title('Side-by-side results',model.annualLabel)+'<button class="button" data-action="sources">'+icon('info')+'Metric definitions</button></div><div class="table-scroll"><table><thead><tr>'+heading+'</tr></thead><tbody>'+ordered.map(row=>'<tr><td><button class="row-label" data-action="detail" data-index="'+model.allRows.indexOf(row)+'">'+escape(row.name)+icon('chevron')+'</button></td><td>'+number(row.annual)+'</td><td>'+percent(row.annualShare)+'</td><td class="'+growthClass(row.annualYoY)+'">'+signed(row.annualYoY)+'</td></tr>').join('')+'</tbody></table></div></section>';
}

function renderWatchlist(){
  const rows=watchlist.filter(item=>datasets[item.dataset]&&tabs[item.view]);
  return '<div class="hero compact-hero"><div><h1>Watchlist</h1><p>Open the vehicle profiles you’ve saved in this browser.</p></div><button class="button" data-action="page" data-key="explorer">'+icon('grid')+'Explore vehicles</button></div><section class="panel table-panel">'+
    (rows.length?'<div class="table-scroll"><table><thead><tr><th scope="col">Name</th><th scope="col">Dataset</th><th scope="col">Remove</th></tr></thead><tbody>'+rows.map(item=>{
      const index=watchlist.indexOf(item);
      return '<tr><td><button class="row-label" data-action="open-watch" data-index="'+index+'">'+escape(item.name)+icon('chevron')+'</button></td><td>'+escape(datasets[item.dataset].label+(datasets[item.dataset].byGroup?' · '+item.makerGroup:''))+'</td><td><button class="button compare-button" data-action="remove-watch" data-index="'+index+'" aria-label="Remove '+escape(item.name)+' from watchlist">'+icon('close')+'</button></td></tr>';
    }).join('')+'</tbody></table></div>':'<p class="empty">Your watchlist is empty. Open a vehicle profile and select Save to watchlist.</p>')+'</section>';
}

function showDetail(row){
  const index=model.allRows.indexOf(row);
  detail.innerHTML='<div class="profile-head"><div><small>'+escape(model.data.label)+' · '+escape(model.annualLabel)+'</small><h2>'+escape(row.name)+'</h2></div><form method="dialog"><button class="button theme-button" aria-label="Close vehicle profile">'+icon('close')+'</button></form></div>'+
    '<div class="profile-stats"><div><small>Volume</small><strong>'+number(row.annual)+'</strong></div><div><small>Market share</small><strong>'+percent(row.annualShare)+'</strong></div><div><small>YoY growth</small><strong class="'+growthClass(row.annualYoY)+'">'+signed(row.annualYoY)+'</strong></div></div>'+
    chart([row])+'<div class="controls profile-actions"><button class="button" data-action="watch" data-index="'+index+'" aria-pressed="'+watched(row)+'">'+icon('bookmark')+(watched(row)?'Remove from watchlist':'Save to watchlist')+'</button><button class="button primary" data-action="compare" data-index="'+index+'">'+icon('compare')+(state.compare.includes(row.name)?'Remove from comparison':'Add to comparison')+'</button></div>';
  if(!detail.open) detail.showModal();
}

function header(){
  const tabs = [['explorer','Explorer','grid'],['compare','Compare','compare'],['watchlist','Watchlist','bookmark']];
  const nav = tabs.map(([key,label,glyph])=>'<button data-action="page" data-key="'+key+'" '+(state.page===key?'class="active" aria-current="page"':'')+'>'+icon(glyph)+label+(key==='compare'&&model.compared.length?'<span class="nav-count">'+model.compared.length+'</span>':'')+'</button>').join('');
  const themeLabel=theme==='dark'?'Switch to light mode':'Switch to dark mode';
  return '<header class="site-header"><div class="header-inner"><button class="brand" data-action="home" aria-label="Motor Index home"><span class="brand-mark">'+icon('logo')+'</span><span class="brand-text"><strong>MOTOR INDEX</strong><small>INDIAN VEHICLE DATA</small></span></button><nav class="primary-nav" aria-label="Main navigation">'+nav+'</nav><div class="header-tools"><button class="button source-button" data-action="sources" aria-label="Data sources">'+icon('database')+'<span>Data sources</span></button><button class="button theme-button" data-action="theme" aria-label="'+themeLabel+'" title="'+themeLabel+'">'+icon(theme==='dark'?'sun':'moon')+'</button></div></div></header>';
}

function categoryEndingYears(){
  const years=displayYears(model.data);
  return years.slice(Math.min(state.range,years.length)-1);
}

function renderCategoryMatrix(){
  const {data,periods,visible,compared}=model;
  const years=categoryEndingYears();
  const where=years.indexOf(state.year);
  const shownRange=periods[0].label+'–'+periods.at(-1).label;
  const showChart=state.display==='chart';
  const sourceChoices=datasetOptions().filter(([key])=>datasets[key].byGroup);
  const chartRows=compared.length?compared:visible.slice(0,MAX_COMPARE);
  const makerNote=data.leadersOnly?'Includes VAHAN’s annual leaders, with additional years where maker counts could be verified.':'Includes the makers published by vahan.ms.';
  return '<section class="category-matrix panel" aria-label="Category market share"><div class="panel-head">'+title('Category View · '+state.makerGroup,shownRange+' · '+data.source)+'<button class="button" data-action="export">'+icon('download')+'Export CSV</button></div>'+
    '<div class="matrix-controls">'+
      field('Vehicle category',select('makerGroup','Vehicle category',Object.keys(data.byGroup).map(name=>[name,name])))+
      field('Show last',select('range','Show last',categoryRanges))+
      field('Ending year','<div class="year-stepper"><button class="button" data-action="year-step" data-key="-1" aria-label="Previous '+state.range+'-year window" '+(where<=0?'disabled':'')+'>‹</button>'+select('year','Ending year',years.map(year=>[year,year]))+'<button class="button" data-action="year-step" data-key="1" aria-label="Next '+state.range+'-year window" '+(where>=years.length-1?'disabled':'')+'>›</button></div>')+
      field('Top makers',select('top','Top makers',[[5,'Top 5'],[10,'Top 10'],[25,'Top 25'],[0,'All available']]))+
      field('Dataset',select('dataset','Dataset',sourceChoices))+
      '<div class="segment" aria-label="Category display"><button data-action="display" data-key="table" aria-pressed="'+!showChart+'" class="'+(!showChart?'active':'')+'">'+icon('table')+'Table</button><button data-action="display" data-key="chart" aria-pressed="'+showChart+'" class="'+(showChart?'active':'')+'">'+icon('bars')+'Chart</button></div></div>'+
    '<div class="matrix-metrics"><span>Display</span>'+check('units','Numbers')+check('share','Market share %')+check('yoy','YoY growth %')+check('listed','Listed only')+'<label class="matrix-search"><input type="search" data-control="query" aria-label="Search manufacturers" placeholder="Search manufacturers" value="'+escape(state.query)+'"></label></div>'+
    (showChart&&chartRows.length?'<div class="matrix-chart">'+(compared.length?comparisonChips():'')+chart(chartRows,state.share?'share':state.units?'units':'yoy')+'</div>':mainTable())+
    '<div class="matrix-note"><p>Share is calculated against all registrations in the selected category for each year. '+makerNote+' A dash indicates an unavailable figure.</p><button class="link-button" data-action="category-breakdown">View category breakdown '+icon('chevron')+'</button></div></section>';
}

function openMakerCategory(dataset='annualSegments'){
  state.dataset=dataset;
  state.year=latestComplete(datasets[dataset]);
  state.range=10;
  resetView('company');
}

function renderExplorer(){
  const {data,annualLabel,isPartial,compared}=model;
  const [heading,,description]=tabs[state.view];
  const activeView=data.byGroup?'category':state.view;
  const nav='<nav class="explorer-nav" aria-label="Dashboard views">'+Object.entries(tabs).map(([key,[label,glyph]])=>'<button data-action="nav" data-key="'+key+'" title="'+label+'" aria-label="'+label+'" '+(key===activeView?'class="active" aria-current="page"':'')+'>'+icon(glyph)+'<span class="nav-label">'+label+'</span></button>').join('')+'</nav>';
  if(data.byGroup) return nav+renderCategoryMatrix();
  const datasetPicker=select('dataset','Dataset',datasetOptions());
  const rangePicker=state.period==='annual'?select('range','Year range',yearRanges):'';
  const showChart=state.display==='chart';
  const trendHeading=compared.length?'Selected comparison':data.byGroup?state.makerGroup+' registrations':state.period==='annual'?'Annual '+(data.calendar||data.months?'registrations':'production'):'Registration trend';
  const trendSubtitle=(state.period==='annual'?(data.months||data.calendar?'Calendar year':'April–March fiscal year'):(state.period==='monthly'?'Monthly':'Quarterly')+' · '+annualLabel)+(isPartial&&state.period==='annual'?' · Latest year is partial':'');
  const selected=compared.length?comparisonChips()+'<button class="link-button trend-compare" data-action="page" data-key="compare">Open comparison '+icon('chevron')+'</button>':'';
  const trend='<section class="panel"><div class="panel-head"><div>'+title(trendHeading,trendSubtitle)+selected+'</div><div class="segment" aria-label="Trend display"><button data-action="display" data-key="chart" aria-pressed="'+showChart+'" class="'+(showChart?'active':'')+'">'+icon('bars')+'Chart</button><button data-action="display" data-key="table" aria-pressed="'+!showChart+'" class="'+(!showChart?'active':'')+'">'+icon('table')+'Table</button></div></div>'+(showChart?chart():trendTable())+'</section>';
  const overview=data.leadersOnly&&state.view==='company'?'Compare the published top five manufacturers in each year.':data.byGroup?'Compare manufacturer volumes and market share within five vehicle segments.':!data.calendar&&!data.months?'Explore vehicle production by segment across fiscal years.':description;
  return '<div class="hero"><div><div class="eyebrow">'+icon('bars')+' INDIA AUTOMOTIVE MARKET</div><h1>'+heading+'</h1><p>'+escape(overview)+'</p></div><div class="hero-actions">'+datasetPicker+select('year','Reporting year',yearOptions(data))+'<button class="button primary" data-action="export">'+icon('download')+'Export CSV</button></div></div>'+
    nav+periodControls()+cards()+
    '<div class="toolbar"><span class="toolbar-label">'+icon('calendar')+escape(annualLabel)+' <span class="toolbar-divider"></span> '+escape(data.label)+'</span><div class="controls">'+rangePicker+'</div></div><div class="visuals">'+trend+mix()+'</div>'+mainTable();
}

function render(){
  model=getModel();
  const {data}=model;
  const page=state.page==='compare'?renderCompare():state.page==='watchlist'?renderWatchlist():renderExplorer();
  app.innerHTML=header()+'<main class="main">'+page+
    '<footer class="page-foot"><span>Source · '+data.source+' · '+coverageLabel(data)+'</span><button class="link-button" data-action="sources">Data and methodology '+icon('chevron')+'</button></footer></main>';
}

function update(keepControl=''){
  const scroll=app.querySelector('.table-panel .table-scroll');
  const position=scroll?[scroll.scrollLeft,scroll.scrollTop]:null;
  const search=['query','compareQuery'].includes(keepControl)?app.querySelector('[data-control="'+keepControl+'"]'):null;
  const caret=search?.selectionStart;
  render();
  if(position){
    const target=app.querySelector('.table-panel .table-scroll');
    if(target) [target.scrollLeft,target.scrollTop]=position;
  }
  if(keepControl){
    const element=app.querySelector('[data-control="'+keepControl+'"]');
    element?.focus({preventScroll:true});
    if(caret!=null) element?.setSelectionRange(caret,caret);
  }
}

function latestComplete(data){
  return data.months ? (data.years.findLast((_,index)=>data.months[index].length===12) || data.years.at(-1)) : data.years.at(-1);
}

function resetView(view){
  const category=Boolean(datasets[state.dataset].byGroup);
  Object.assign(state,{view,period:view==='company'&&datasets[state.dataset].months?'monthly':'annual',query:'',min:0,listed:false,top:category?5:10,
    group:'',breakdown:'category',makerGroup:'Two-wheelers',compare:[],sort:'',direction:-1,display:category?'table':'chart',compareQuery:'',
    units:!category,share:true,yoy:!category});
}

function switchView(view){
  if((view==='company'&&state.dataset==='production')||model.data.byGroup){
    const nextDataset=state.dataset==='segments'?'registrations':'annual';
    state.dataset=datasets[nextDataset]?nextDataset:'registrations';
    state.year=latestComplete(datasets[state.dataset]);
  }
  const makerGroup=state.makerGroup;
  resetView(view);
  if(datasets[state.dataset].byGroup){
    state.period='annual';
    state.makerGroup=makerGroup;
  }
}

function currentPage(){
  const route=location.hash.slice(1);
  return route==='compare'||route==='watchlist'?route:'explorer';
}

function changePage(page){
  const target=page==='explorer'?(datasets[state.dataset].byGroup?'#category':''):'#'+page;
  if(location.hash!==target) history.pushState(null,'',target||location.pathname+location.search);
  state.page=page;
  render();
  window.scrollTo(0,0);
}

function notice(message){
  const toast=document.querySelector('#toast');
  toast.textContent=message;
  toast.style.display='block';
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>{toast.style.display='none';},3500);
}

function exportCsv(all=false){
  const {periods,filtered,annualLabel}=model;
  const category=isCategoryMatrix();
  const exported=state.page==='compare'?model.compared:category&&!all?model.visible:filtered;
  if (!exported.length) return notice('No matching rows to export.');
  const headers=['Name','Dataset','Year total ('+annualLabel+')','Year total YoY (%)'];
  if(category) headers.splice(2,0,'Vehicle category');
  for(const period of periods){
    headers.push(period.label+' units',period.label+' market share (%)',period.label+' YoY (%)');
    if(category) headers.push(period.label+' total category registrations');
  }
  const decimal = value=>value==null?'':value.toFixed(2);
  const cell = value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const rows=exported.map(row=>{
    const safeName=/^[=+\-@\t\r]/.test(row.name)?"'"+row.name:row.name;
    const values=[safeName,model.data.label,row.annual,decimal(row.annualYoY)];
    if(category) values.splice(2,0,state.makerGroup);
    periods.forEach((_,i)=>{
      values.push(row.values[i],decimal(row.shares[i]),decimal(row.growth[i]));
      if(category) values.push(model.totals[i]);
    });
    return values.map(cell).join(',');
  });
  const file=new Blob(['\uFEFF',headers.map(cell).join(','),'\r\n',rows.join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;
  link.download='motor-index-'+state.dataset+'-'+state.view+'-'+state.year+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notice(number(exported.length)+' rows exported');
}

function showSources(){
  dialog.innerHTML=`
    <h2>Data sources and coverage</h2>
    <p><strong>Annual registrations, ${escape(coverageLabel(datasets.annual||datasets.registrations))}.</strong> The MoRTH VAHAN Public Dashboard supplies national vehicle class, category, fuel and emissions figures. These charts include active and archived registrations. RTO participation and record coverage vary over time.</p>
    <p><strong>Annual manufacturers.</strong> The dataset includes VAHAN’s published leaders and their available annual counts, nationally and within five official vehicle groups. A dash indicates a figure that could not be verified. Shares use the full published national or category total with the same active and archived filters as the maker counts.</p>
    <p><a href="https://www.analytics.parivahan.gov.in/analytics/publicdashboard/vahan?lang=en" target="_blank" rel="noreferrer">MoRTH VAHAN Public Dashboard</a></p>
    <p><strong>Monthly registrations, January 2021–August 2026.</strong> The India Vehicle Stats country snapshot provides manufacturer and vehicle breakdowns. Its coverage can differ from VAHAN Public Dashboard totals.</p>
    <p><a href="https://github.com/Vonter/india-vehicle-stats" target="_blank" rel="noreferrer">India Vehicle Stats</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a></p>
    <p><strong>Detailed makers by segment, 2020–2025.</strong> The vahan.ms annual snapshot covers manufacturers in five segments. It normalizes maker names and groups smaller makers under Others.</p>
    <p><a href="https://vahan.ms/llms.txt" target="_blank" rel="noreferrer">vahan.ms coverage and methodology</a></p>
    <p><strong>Production, FY 2016–17 to FY 2025–26.</strong> MoRTH and SIAM supply production for two-wheelers, three-wheelers, passenger vehicles and commercial vehicles, shown here rounded to thousands.</p>
    <p><a href="https://morth.gov.in/backend/documents/uploaded/RTYB_Publication_2019_20%20%281%29.pdf" target="_blank" rel="noreferrer">MoRTH Road Transport Year Book, annexure 1.2</a> · <a href="https://www.bharat-mobility.com/img/pdf/SIAMANNUALREPORT2022-23-compressed.pdf#page=18" target="_blank" rel="noreferrer">SIAM 2022–23</a> · <a href="https://www.siam.in/uploads/filemanager/SIAM-Annual-Report-24-25.pdf#page=13" target="_blank" rel="noreferrer">SIAM 2024–25</a> · <a href="https://www.siam.in/uploads/Know/AnnualReport/11007file_SIAM-Annual-Report-2025-26.pdf#page=38" target="_blank" rel="noreferrer">SIAM 2025–26</a></p>
    <p>Year-on-year growth compares matching months where a monthly snapshot has a partial year. Search and row filters leave market-share denominators intact. The listed-maker filter uses a curated set of reporting entities.</p>
    <form method="dialog" class="controls"><a class="button" href="data/vehicles.json" download>Download data snapshot</a><button class="button primary">Done</button></form>`;
  dialog.showModal();
}

function handleAction(event){
  const button=event.target.closest('button[data-action]');
  if(!button) return;
  const {action,key,index}=button.dataset;
  if(action==='sources') return showSources();
  if(action==='export') return exportCsv(key==='all');
  if(action==='theme'){
    theme=theme==='dark'?'light':'dark';
    savePreference('theme',theme);
    document.documentElement.dataset.theme=theme;
    update();
    app.querySelector('[data-action="theme"]').focus({preventScroll:true});
    return;
  }
  if(action==='page') return changePage(key);
  if(action==='home'){
    switchView('industry');
    return changePage('explorer');
  }
  if(action==='detail') return showDetail(model.allRows[Number(index)]);
  if(action==='open-watch'){
    const item=watchlist[Number(index)];
    if(!item) return;
    resetView(item.view);
    Object.assign(state,{dataset:item.dataset,group:item.group,makerGroup:item.makerGroup,breakdown:item.breakdown});
    state.year=latestComplete(datasets[state.dataset]);
    if(!datasets[state.dataset].months) state.period='annual';
    update();
    const row=model.allRows.find(candidate=>candidate.name===item.name);
    if(row) return showDetail(row);
    return notice('This entry is unavailable in the current snapshot.');
  }
  if(action==='watch'){
    const row=model.allRows[Number(index)];
    const item={...scope(),name:row.name};
    watchlist=watched(row)?watchlist.filter(entry=>watchKey(entry)!==watchKey(item)):[...watchlist,item];
    savePreference('watchlist',watchlist);
    update();
    showDetail(model.allRows.find(candidate=>candidate.name===row.name));
    detail.querySelector('[data-action="watch"]').focus();
    return;
  }
  if(action==='remove-watch'){
    watchlist=watchlist.filter((_,i)=>i!==Number(index));
    savePreference('watchlist',watchlist);
  }
  if(action==='maker-segments'){
    openMakerCategory(model.data.leadersOnly?'annualSegments':'segments');
    return changePage('explorer');
  }
  if(action==='category-breakdown'){
    state.dataset=datasets.annual?'annual':'registrations';
    state.year=latestComplete(datasets[state.dataset]);
    resetView('category');
    return changePage('explorer');
  }
  if(action==='nav'){
    if(key==='category'&&datasets.annualSegments){
      if(!model.data.byGroup) openMakerCategory();
    }else switchView(key);
    return changePage('explorer');
  }
  if(action==='year-step'){
    const years=categoryEndingYears();
    const next=years[years.indexOf(state.year)+Number(key)];
    if(next!==undefined) state.year=next;
  }
  if(action==='drill'){
    const name=model.allRows[Number(index)].name;
    resetView('group');
    state.group=name;
  }
  if(action==='sort'){
    state.direction=state.sort===key?-state.direction:key==='name'?1:-1;
    state.sort=key;
  }
  if(action==='reset-sort') state.sort='';
  if(action==='compare-sort'){
    state.compareDirection=state.compareSort===key?-state.compareDirection:key==='name'?1:-1;
    state.compareSort=key;
  }
  if(action==='display') state.display=key;
  if(action==='clear') state.compare=[];
  if(action==='compare'){
    const name=model.allRows[Number(index)]?.name;
    if(!name) return;
    if(state.compare.includes(name)) state.compare=state.compare.filter(item=>item!==name);
    else if(state.compare.length<MAX_COMPARE) state.compare.push(name);
    else return notice('Select up to '+MAX_COMPARE+' rows for comparison.');
    if(detail.open){
      update();
      showDetail(model.allRows.find(row=>row.name===name));
      detail.querySelector('[data-action="compare"]').focus();
      return;
    }
  }
  update();
  if(['sort','compare-sort','display','compare'].includes(action)){
    const replacement=[...app.querySelectorAll('button[data-action="'+action+'"]')].find(item=>
      item.dataset.key===key && item.dataset.index===index && Boolean(item.closest('table'))===Boolean(button.closest('table')));
    replacement?.focus({preventScroll:true});
  }
  if(action==='compare' && state.compare.length===1 && button.closest('table')) app.querySelector('.visuals')?.scrollIntoView({behavior:'smooth',block:'nearest'});
}
app.addEventListener('click',handleAction);
detail.addEventListener('click',handleAction);

app.addEventListener('input',event=>{
  const key=event.target.dataset.control;
  if(!['query','compareQuery'].includes(key)) return;
  state[key]=event.target.value;
  update(key);
});

app.addEventListener('change',event=>{
  const element=event.target;
  const key=element.dataset.control;
  if(!key || ['query','compareQuery'].includes(key)) return;
  if(key==='view'){
    switchView(element.value);
    return update(key);
  }
  if(element.type==='checkbox'){
    const metrics=['units','share','yoy'];
    if(metrics.includes(key) && metrics.filter(metric=>state[metric]).length===1 && state[key] && !element.checked){
      element.checked=true;
      return notice('Keep at least one metric selected.');
    }
    state[key]=element.checked;
  }else if(['year','range','min','top'].includes(key)) state[key]=Math.max(0,Number(element.value)||0);
  else state[key]=element.value;
  if(key==='dataset'){
    const data=datasets[state.dataset];
    if(data.byGroup){
      resetView('company');
      state.period='annual';
    }else if(state.view==='company'&&!data.dimensions.company) resetView('industry');
    else resetView(state.view);
    state.year=latestComplete(data);
    if(state.page==='explorer'&&(data.byGroup||location.hash==='#category')) return changePage('explorer');
  }
  if(key==='period') state.sort='';
  if(key==='range'&&isCategoryMatrix()){
    const first=categoryEndingYears()[0];
    if(state.year<first) state.year=first;
  }
  if(key==='group'||key==='breakdown'||key==='makerGroup'){
    state.compare=[];
    state.compareQuery='';
    state.sort='';
  }
  update(key);
});

window.addEventListener('popstate',()=>{
  if(!datasets) return;
  state.page=currentPage();
  if(state.page==='explorer'){
    if(location.hash==='#category'&&datasets.annualSegments&&!datasets[state.dataset].byGroup) openMakerCategory();
    if(!location.hash&&datasets[state.dataset].byGroup) switchView('industry');
  }
  render();
});

async function readJson(url, options={}){
  const response=await fetch(url,options);
  if(!response.ok) throw new Error('Unable to load '+url);
  return response.json();
}

async function readPublicDataset(url, timeout, path){
  try{
    const result=await readJson(path?new URL(path,url):url,{signal:AbortSignal.timeout(timeout)});
    if(result.annual?.coverage==='active-and-archived'&&result.annualSegments?.coverage==='active-and-archived'&&result.registrations?.dimensions?.company&&result.production?.dimensions?.group) return result;
  }catch{
    // A slow or unavailable public source should not prevent the dashboard from loading.
  }
  return null;
}

async function loadDatasets(){
  const config=await readJson('config.json',{cache:'no-cache',signal:AbortSignal.timeout(1800)}).catch(()=>null);
  if(config?.apiUrl){
    const apiData=await readPublicDataset(config.apiUrl,2200,'/api/vehicles');
    if(apiData) return apiData;
  }
  if(config?.snapshotUrl){
    const publicData=await readPublicDataset(config.snapshotUrl,1800);
    if(publicData) return publicData;
  }
  return readJson('data/vehicles.json');
}

try{
  datasets=await loadDatasets();
  state.page=currentPage();
  if(!datasets.annual) state.dataset='registrations';
  state.year=latestComplete(datasets[state.dataset]);
  resetView('industry');
  if(location.hash==='#category'&&datasets.annualSegments) openMakerCategory();
  render();
}catch(error){
  app.innerHTML='<main class="main"><h1>Motor Index</h1><p class="empty">The vehicle data could not be loaded. Refresh the page to try again.</p></main>';
  console.error(error);
}
