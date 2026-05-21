let tc: HTMLElement|null = null
function gc():HTMLElement{ if(!tc){tc=document.createElement('div');tc.className='admin-toast-container';document.body.appendChild(tc)}; return tc }
export function showToast(msg:string, type:'success'|'error'|'info'='info'):void{
  const t=document.createElement('div'); t.className=`admin-toast ${type}`; t.textContent=msg
  gc().appendChild(t)
  setTimeout(()=>{
    t.classList.add('admin-toast--exit')
    t.addEventListener('transitionend',()=>t.remove())
  },3000)
}
