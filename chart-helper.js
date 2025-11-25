// Gráfico simples de barras usando Chart.js
// Este arquivo será incluído no index.html

// Função para renderizar gráfico de barras
function renderProblemaChart(canvasId, data) {
  if(!window.Chart) return;
  const canvas = document.getElementById(canvasId);
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const isDark = document.body.classList.contains('dark');
  const textColor = isDark ? '#eee' : '#222';
  const gridColor = isDark ? '#444' : '#ccc';
  const bgBar = isDark ? '#ff4d4d' : '#d00';
  return new Chart(ctx, {
    type:'bar',
    data:{
      labels:data.labels,
      datasets:[{
        label:'Problemas por veículo',
        data:data.values,
        backgroundColor:bgBar
      }]
    },
    options:{
      responsive:true,
      plugins:{
        legend:{display:false},
        title:{display:true,text:'Frequência de problemas por veículo',color:textColor}
      },
      scales:{
        x:{ticks:{color:textColor},grid:{color:gridColor}},
        y:{beginAtZero:true,ticks:{color:textColor},grid:{color:gridColor}}
      }
    }
  });
}

// Re-render simples em mudança de tema (não preserva instâncias antigas)
document.addEventListener('themechange', ()=>{
  const ids=['chart-problemas','chart-problemas-viz'];
  ids.forEach(id=>{
    const canvas=document.getElementById(id);
    if(canvas){
      const parent=canvas.parentElement;
      // Recupera labels/values salvos em data-* se existirem
      const labels=canvas.dataset.labels?JSON.parse(canvas.dataset.labels):null;
      const values=canvas.dataset.values?JSON.parse(canvas.dataset.values):null;
      if(labels&&values){
        // Destrói gráfico existente
        if(canvas._chartInstance){
          canvas._chartInstance.destroy();
        }
        const chart=renderProblemaChart(id,{labels,values});
        if(chart){ canvas._chartInstance=chart; }
      }
    }
  });
});
