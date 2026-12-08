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
  compare:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>'
};

const tabs = {
  industry:['Industry overview','grid','Compare registration and production trends across India’s vehicle segments.'],
  company:['Company view','factory','Compare vehicle registrations by manufacturer, month, quarter or year.'],
  category:['Category view','tag','Compare reported vehicle categories and their share of registrations.'],
  group:['Category groups','layers','Compare broad vehicle segments and drill into the classes they contain.']
};
const chartColors = ['#c9ed6a','#73cfad','#73a9f5','#e5aa69','#ab98f4','#7c887c','#ee9baf'];
const groupColors = Object.fromEntries(['Two-wheelers','Passenger vehicles','Three-wheelers','Commercial vehicles','Tractors','Other vehicles','Construction equipment'].map((name,i)=>[name,chartColors[i]]));
const groupIcons = {'Two-wheelers':'bike','Passenger vehicles':'car','Three-wheelers':'car','Commercial vehicles':'truck','Tractors':'truck'};
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const app = document.querySelector('#app');
const dialog = document.querySelector('#source-dialog');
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
  view:'industry',dataset:'registrations',year:0,range:5,period:'annual',top:10,
  query:'',min:0,listed:false,units:true,share:true,yoy:true,display:'chart',
  group:'',compare:[],sort:'',direction:-1
};
let datasets;
let model;
let toastTimeout;

function makePeriods(data) {
  const years = data.years.filter(year=>year<=state.year).slice(-Number(state.range));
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
  const dimension = state.view==='industry'?'group':state.view==='category'&&data.months?state.breakdown:state.view;
  const baseRows = data.byGroup?.[state.makerGroup] || data.dimensions[dimension] || [];
  const rows = (state.view==='group' && state.group ? data.dimensions.class.filter(row=>row.group===state.group) : baseRows);
  const segmentTotal=data.segmentTotals?.[state.makerGroup];
  const totalsFor = period => {
    if(segmentTotal) return segmentTotal.current[data.years.indexOf(period.year)] ?? null;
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
    return {...row, values, annual:valuesFor(data,row,annual), annualYoY:growth(valuesFor(data,row,annual),row.prior ? row.prior[data.years.indexOf(state.year)] : valuesFor(data,row,previousPeriod(data,annual))),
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

function chart() {
  const {periods,totals,compared,yoys,data} = model;
  const series = compared.length ? compared.map((row,index)=>({label:row.name,values:row.values,color:groupColors[row.name]||chartColors[index],growth:row.growth})) : [{label:data.noun[0].toUpperCase()+data.noun.slice(1),values:totals,color:chartColors[0],growth:yoys}];
  const max=Math.max(1,...series.flatMap(item=>item.values));
  const base=10**Math.floor(Math.log10(max/4));
  const step=Math.ceil(max/4/base)*base;
  const last=periods.length-1;
  const ticks=Array.from({length:5},(_,index)=>compact(step*(4-index)));
  const legend='<div class="chart-legend-list">'+series.map(item=>'<span class="chart-legend"><i class="dot" style="background:'+item.color+'"></i>'+escape(item.label)+'</span>').join('')+'</div>';
  const bars = periods.map((period,i)=>'<div class="bar-slot">'+series.map(item=>{
    const value=item.values[i];
    if (value==null) return '';
    const tooltip=period.label+' · '+number(value)+(item.growth[i]==null?'':' · '+signed(item.growth[i])+' YoY');
    const growthLabel=!compared.length && item.growth[i]!=null && periods.length<=8 ? '<span aria-hidden="true" class="bar-growth '+growthClass(item.growth[i])+'">'+signed(item.growth[i])+'</span>' : '';
    return '<button class="bar '+(compared.length?'colored':i===last?'latest':'')+'" style="--height:'+Math.max(1,100*value/(step*4))+'%;--color:'+item.color+'" aria-label="'+escape(item.label+' '+tooltip)+'">'+growthLabel+'<span class="bar-tooltip" aria-hidden="true">'+escape(tooltip)+'</span></button>';
  }).join('')+'</div>').join('');
  return '<div class="panel-body">'+legend+'<div class="plot" aria-label="Volume by period"><div class="axis">'+ticks.map(tick=>'<span>'+tick+'</span>').join('')+'</div><div class="plot-area"><div class="gridlines">'+ticks.map(()=>'<i></i>').join('')+'</div>'+bars+'</div><div></div><div class="period-axis">'+periods.map((p,i)=>'<span class="'+(i===last?'latest':i%2&&periods.length>6?'mobile-skip':'')+'">'+escape(p.label)+'</span>').join('')+'</div></div></div>';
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
  const overview=state.view==='industry';
  const rowName = state.view==='company'?'Manufacturer':state.view==='category'?(data.months&&state.breakdown==='fuel'?'Fuel type':data.months&&state.breakdown==='standard'?'Emission standard':'Vehicle category'):state.group?'Vehicle class':'Vehicle segment';
  const headings = overview ? sortHead('annual','Volume')+'<th scope="col">Market share</th><th scope="col">YoY growth</th><th scope="col">Compare</th>' : periods.map((p,i)=>sortHead('period-'+i,p.label)).join('')+sortHead('annual','Year total')+'<th scope="col">Compare</th>';
  const compareButton=(row,index)=>'<button class="button compare-button" data-action="compare" data-index="'+index+'" aria-pressed="'+state.compare.includes(row.name)+'" aria-label="Compare '+escape(row.name)+'">'+icon(state.compare.includes(row.name)?'bars':'compare')+'</button>';
  return '<section class="panel table-panel"><div class="panel-head">'+title(overview?'Segment performance':rowName+' comparison',overview?'Volume, market share and year-on-year growth · '+annualLabel:'Click a column to sort. Select up to four rows to chart together.')+'<div class="controls">'+(overview?'<button class="button" data-action="nav" data-key="group" '+(!data.dimensions.class?'hidden':'')+'>Explore groups '+icon('chevron')+'</button>':'<button class="button" data-action="reset-sort">Reset sort</button>')+'</div></div>'+
    (visible.length?'<div class="table-scroll"><table><thead><tr>'+sortHead('name',rowName)+headings+'</tr></thead><tbody>'+visible.map((row,i)=>{
      const index=allRows.indexOf(row);
      const label='<span class="row-index">'+String(i+1).padStart(2,'0')+'</span>'+(groupColors[row.name]?'<i class="dot" style="background:'+groupColors[row.name]+'"></i>':'')+escape(row.name);
      const canDrill=(overview||state.view==='group')&&!state.group&&data.dimensions.class?.some(item=>item.group===row.name);
      const first=canDrill?'<button class="row-label" data-action="drill" data-index="'+index+'">'+label+icon('chevron')+'</button>':'<span class="row-label">'+label+'</span>';
      const cells=overview?'<td>'+number(row.annual)+'</td><td>'+percent(model.annualTotal?100*row.annual/model.annualTotal:null)+'</td><td class="'+growthClass(row.annualYoY)+'">'+signed(row.annualYoY)+'</td>':
        row.values.map((value,j)=>'<td>'+(state.units?number(value):'')+(state.share?'<span class="cell-sub">'+percent(row.shares[j])+' share</span>':'')+(state.yoy?'<span class="cell-sub '+growthClass(row.growth[j])+'">'+signed(row.growth[j])+' YoY</span>':'')+'</td>').join('')+'<td>'+number(row.annual)+'</td>';
      return '<tr><td>'+first+'</td>'+cells+'<td>'+compareButton(row,index)+'</td></tr>';
    }).join('')+'</tbody></table></div>':'<div class="empty">No rows match the current filters.</div>')+
    '<div class="table-foot"><span>Showing '+number(visible.length)+' of '+number(filtered.length)+' rows</span>'+(filtered.length>visible.length?'<button class="link-button" data-action="export">Download all filtered rows</button>':'')+'</div></section>';
}

function yearOptions(data){
  return data.years.slice().reverse().map(year=>{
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
  if(state.view==='category' && data.months && datasets.segments) selector.push('<button class="button" data-action="maker-segments">'+icon('factory')+'Makers by segment</button>');
  if(state.view==='category' && data.months) selector.push(field('Breakdown',select('breakdown','Breakdown',[['category','Vehicle category'],['fuel','Fuel type'],['standard','Emission standard']])));
  if(state.view==='group' && data.dimensions.class) selector.push(field('Vehicle segment',select('group','Vehicle segment',[['','All segments'],...data.dimensions.group.map(row=>[row.name,row.name])])));
  if(state.view!=='industry'){
    selector.push(field('Rows',select('top','Number of rows',[[10,'Top 10'],[25,'Top 25'],[50,'Top 50'],[100,'Top 100'],[0,'All rows']])));
    selector.push(check('units','Units'),check('share','Market share'),check('yoy','YoY growth'));
  }
  return selector.length?'<div class="panel filter-panel">'+selector.join('')+'</div>':'';
}

function render(){
  model=getModel();
  const {data,annualLabel,isPartial,compared}=model;
  const [heading,,description]=tabs[state.view];
  const nav=Object.entries(tabs).map(([key,[label,glyph]])=>'<button data-action="nav" data-key="'+key+'" title="'+label+'" aria-label="'+label+'" '+(key===state.view?'class="active" aria-current="page"':'')+'>'+icon(glyph)+'<span class="nav-label">'+label+'</span></button>').join('');
  const navSource='<button data-action="sources" title="Data sources" aria-label="Data sources">'+icon('database')+'<span class="nav-label">Data sources</span></button>';
  const datasetPicker=select('dataset','Dataset',Object.entries(datasets).map(([key,item])=>[key,item.label]));
  const rangeOptions=[[3,'Last 3 years'],[5,'Last 5 years'],[99,'All years']];
  const rangePicker=state.period==='annual'?select('range','Year range',rangeOptions):'';
  const showChart=state.display==='chart';
  const trendHeading=compared.length?'Selected comparison':data.byGroup?state.makerGroup+' registrations':state.period==='annual'?'Annual '+(data.months?'registrations':'production'):'Registration trend';
  const trendSubtitle=(state.period==='annual'?(data.months||data.calendar?'Calendar year':'April–March fiscal year'):(state.period==='monthly'?'Monthly':'Quarterly')+' · '+annualLabel)+(isPartial&&state.period==='annual'?' · Latest year is partial':'');
  const selected=compared.length?'<div class="compare-list">'+compared.map(row=>'<button class="compare-chip" data-action="compare" data-index="'+model.allRows.indexOf(row)+'" aria-label="Remove '+escape(row.name)+' from comparison">'+escape(row.name)+' ×</button>').join('')+'<button class="link-button" data-action="clear">Clear</button></div>':'';
  const trend='<section class="panel"><div class="panel-head"><div>'+title(trendHeading,trendSubtitle)+selected+'</div><div class="segment" aria-label="Trend display"><button data-action="display" data-key="chart" aria-pressed="'+showChart+'" class="'+(showChart?'active':'')+'">'+icon('bars')+'Chart</button><button data-action="display" data-key="table" aria-pressed="'+!showChart+'" class="'+(!showChart?'active':'')+'">'+icon('table')+'Table</button></div></div>'+(showChart?chart():trendTable())+'</section>';
  app.innerHTML='<aside class="sidebar"><button class="brand" data-action="nav" data-key="industry" aria-label="Motor Index home"><span class="brand-mark">'+icon('logo')+'</span><span class="brand-text"><strong>Motor Index</strong><small>VEHICLE ANALYTICS</small></span></button><nav class="nav" aria-label="Dashboard views"><p class="nav-caption">EXPLORE DATA</p>'+nav+'</nav><div class="sidebar-foot">'+navSource+'<div class="workspace"><span class="flag" aria-hidden="true">🇮🇳</span><span class="workspace-copy"><strong>India</strong><small>Vehicle data</small></span></div></div></aside>'+
    '<div class="shell"><header class="topbar"><div class="crumb"><span>Analytics</span>'+icon('chevron')+'<strong>'+heading+'</strong></div><div class="top-right"><button class="pill" data-action="sources"><i class="dot"></i>'+data.source+'</button></div></header>'+
    '<main class="main"><div class="hero"><div><div class="eyebrow">'+icon('bars')+' INDIA AUTOMOTIVE MARKET</div><h1>'+heading+'</h1><p>'+escape(data.byGroup?'Compare manufacturer volumes and market share within five vehicle segments.':!data.months?'Explore vehicle production by segment across fiscal years.':description)+'</p></div><div class="hero-actions">'+datasetPicker+select('year','Reporting year',yearOptions(data))+'<button class="button primary" data-action="export">'+icon('download')+'Export CSV</button></div></div>'+
    periodControls()+cards()+'<div class="toolbar"><span class="toolbar-label">'+icon('calendar')+escape(annualLabel)+' <span class="toolbar-divider"></span> '+escape(data.label)+'</span><div class="controls">'+rangePicker+'</div></div><div class="visuals">'+trend+mix()+'</div>'+mainTable()+
    '<footer class="page-foot"><span>Source · '+data.source+(data.byGroup?' · Smaller makers may be grouped under Others':data.months?' · Coverage varies by RTO':' · Segment counts rounded to thousands')+'</span><button class="link-button" data-action="sources">Data and methodology '+icon('chevron')+'</button></footer></main></div>';
}

function update(keepControl=''){
  const scroll=app.querySelector('.table-panel .table-scroll');
  const position=scroll?[scroll.scrollLeft,scroll.scrollTop]:null;
  const search=keepControl==='query'?app.querySelector('[data-control="query"]'):null;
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
  Object.assign(state,{view,period:view==='company'?'monthly':'annual',query:'',min:0,listed:false,top:10,
    group:'',breakdown:'category',makerGroup:'Two-wheelers',compare:[],sort:'',direction:-1,display:'chart'});
}

function notice(message){
  const toast=document.querySelector('#toast');
  toast.textContent=message;
  toast.style.display='block';
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>{toast.style.display='none';},3500);
}

function exportCsv(){
  const {periods,filtered,annualLabel}=model;
  if (!filtered.length) return notice('No matching rows to export.');
  const headers=['Name','Dataset','Year total ('+annualLabel+')','Year total YoY (%)'];
  for(const period of periods) headers.push(period.label+' units',period.label+' market share (%)',period.label+' YoY (%)');
  const decimal = value=>value==null?'':value.toFixed(2);
  const cell = value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const rows=filtered.map(row=>{
    const values=[row.name,model.data.label,row.annual,decimal(row.annualYoY)];
    periods.forEach((_,i)=>values.push(row.values[i],decimal(row.shares[i]),decimal(row.growth[i])));
    return values.map(cell).join(',');
  });
  const file=new Blob(['\uFEFF',headers.map(cell).join(','),'\r\n',rows.join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;
  link.download='motor-index-'+state.dataset+'-'+state.view+'-'+state.year+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notice(number(filtered.length)+' rows exported');
}

function showSources(){
  dialog.innerHTML='<h2>Data sources and coverage</h2><p><strong>Registrations.</strong> The India Vehicle Stats country export covers January 2021 to August 2026 from participating VAHAN offices. This snapshot reports manufacturer, category, class, fuel and emissions as separate breakdowns.</p><p><a href="https://github.com/Vonter/india-vehicle-stats" target="_blank" rel="noreferrer">India Vehicle Stats</a> · <a href="https://vahan.parivahan.gov.in/vahan4dashboard/" target="_blank" rel="noreferrer">MoRTH VAHAN dashboard</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a> · <a href="data/vehicles.json" download>Download derived data</a></p><p><strong>Makers by segment.</strong> An annual vahan.ms snapshot covers 2020–2025 for two-wheelers, three-wheelers, passenger cars, commercial vehicles and tractors. The source normalizes maker names and groups smaller makers in Others. Coverage and segment definitions can differ from the main VAHAN snapshot. <a href="https://vahan.ms/llms.txt" target="_blank" rel="noreferrer">vahan.ms coverage and methodology</a></p><p><strong>Production.</strong> SIAM reports cover FY 2018–19 to FY 2024–25 for two-wheelers, three-wheelers, passenger vehicles and commercial vehicles. The dashboard shows these counts rounded to thousands.</p><p><a href="https://www.siam.in/uploads/filemanager/SIAM-Annual-Report-24-25.pdf#page=13" target="_blank" rel="noreferrer">SIAM Annual Report 2024–25</a> · <a href="https://www.bharat-mobility.com/img/pdf/SIAMANNUALREPORT2022-23-compressed.pdf#page=18" target="_blank" rel="noreferrer">SIAM Annual Report 2022–23</a></p><p><strong>Calculations.</strong> Year-on-year growth uses matching months for partial registration years. Shares use the entire selected breakdown before search, listing or row-limit filters. Vehicle segments group source vehicle classes. The listed-maker filter uses a curated set of reporting entities; registration records themselves carry no listing field.</p><form method="dialog" class="controls"><button class="button primary">Done</button></form>';
  dialog.showModal();
}

app.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(!button) return;
  const {action,key,index}=button.dataset;
  if(action==='sources') return showSources();
  if(action==='export') return exportCsv();
  if(action==='maker-segments'){
    state.dataset='segments';
    state.year=latestComplete(datasets.segments);
    resetView('company');
    state.period='annual';
  }
  if(action==='nav'){
    if((key==='company' && state.dataset==='production') || (key!=='company' && model.data.byGroup)){
      state.dataset='registrations';
      state.year=latestComplete(datasets.registrations);
    }
    const makerGroup=state.makerGroup;
    resetView(key);
    if(datasets[state.dataset].byGroup){
      state.period='annual';
      state.makerGroup=makerGroup;
    }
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
  if(action==='display') state.display=key;
  if(action==='clear') state.compare=[];
  if(action==='compare'){
    const name=model.allRows[Number(index)]?.name;
    if(!name) return;
    if(state.compare.includes(name)) state.compare=state.compare.filter(item=>item!==name);
    else if(state.compare.length<4) state.compare.push(name);
    else return notice('Select up to four rows for comparison.');
  }
  update();
  if(action==='sort'||action==='display'||action==='compare'){
    const replacement=[...app.querySelectorAll('button[data-action="'+action+'"]')].find(item=>
      item.dataset.key===key && item.dataset.index===index && Boolean(item.closest('table'))===Boolean(button.closest('table')));
    replacement?.focus({preventScroll:true});
  }
  if(action==='compare' && state.compare.length===1 && button.closest('table')) app.querySelector('.visuals').scrollIntoView({behavior:'smooth',block:'nearest'});
});

app.addEventListener('input',event=>{
  if(event.target.dataset.control!=='query') return;
  state.query=event.target.value;
  update('query');
});

app.addEventListener('change',event=>{
  const element=event.target;
  const key=element.dataset.control;
  if(!key || key==='query') return;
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
  }
  if(key==='period') state.sort='';
  if(key==='group'||key==='breakdown'||key==='makerGroup'){
    state.compare=[];
    state.sort='';
  }
  update(key);
});

try{
  const response=await fetch('data/vehicles.json');
  if(!response.ok) throw new Error('Dataset unavailable');
  datasets=await response.json();
  state.year=latestComplete(datasets.registrations);
  state.breakdown='category';
  render();
}catch(error){
  app.innerHTML='<main class="main"><h1>Motor Index</h1><p class="empty">The vehicle data could not be loaded. Refresh the page to try again.</p></main>';
  console.error(error);
}
