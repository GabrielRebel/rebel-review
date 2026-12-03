export const latest = p=>p.versions.at(-1);
export const getFeed = (projects,filter) => projects.filter(p=>filter==='All'||latest(p).status===filter).sort((a,b)=>latest(b).added-latest(a).added);
export function addVersion(project, cut){
 const previous=latest(project);
 if(previous?.status==='Changes') previous.status='Superseded';
 const version={...cut,n:(previous?.n||0)+1, status:'Review',liked:false,notes:[],reply:'',added:cut.added??Date.now()};
 project.versions.push(version);return version;
}
export function changePacket(project,cut){
 return {project:project.title,projectId:project.id,version:cut.n,feedback:cut.notes.map(({text,t})=>({text,seconds:t})),reviewAssistant:cut.reply||null};
}
