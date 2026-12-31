if(!matchMedia('(prefers-reduced-motion:reduce)').matches && document.createElement('canvas').getContext('webgl2')){
 import('/assets/home/motion.js?v=20270101').catch(()=>{document.body.classList.remove('live');document.querySelector('#motion').hidden=true})
}