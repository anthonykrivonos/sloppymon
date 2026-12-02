// Offline release census. An appearance is a binding in the adaptation, not a newly sculpted face.
import { census } from './cast-census.js';
const rows=census(), cell=v=>'"'+String(v??'').replaceAll('"','""')+'"', csv=r=>console.log(r.map(cell).join(','));
if(process.argv[2]==='bindings'){
  csv(['identity','role','context','location','label','slot']);
  for(const r of rows)csv([r.id,r.role,r.path,r.place,r.label,r.slot]);
}else{
  const people=new Map();for(const r of rows){const p=people.get(r.id)||{role:r.role,contexts:new Set(),names:new Set(),count:0};p.count++;p.names.add(r.label);p.contexts.add(r.path);people.set(r.id,p);}
  csv(['identity','role','player','appearance_count','contexts','observed_labels']);
  for(const id of [...people.keys()].sort()){const p=people.get(id);csv([id,p.role,id==='person:red',p.count,[...p.contexts].sort().join('; '),[...p.names].sort().join('; ')]);}
}
