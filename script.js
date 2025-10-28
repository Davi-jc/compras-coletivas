// Regras e parâmetros
const descontoPorVolume = qty => {
  if (qty >= 100) return 0.15;
  if (qty >= 50) return 0.10;
  if (qty >= 10) return 0.05;
  return 0.0;
};

const validarInput = data => {
  const errors=[];
  if (!Array.isArray(data.pedidos)) errors.push('pedidos deve ser array');
  if (!Array.isArray(data.cotacoes)) errors.push('cotacoes deve ser array');
  if (typeof data.frete !== 'number') errors.push('frete deve ser número');
  return { ok: errors.length===0, errors };
};

const consolidar = data => {
  const pedidos = data.pedidos; 
  const cotacoes = data.cotacoes; 
  const freteTotal = data.frete;

  const demandaPorItem = pedidos.reduce((acc,p)=> ({...acc, [p.item]:(acc[p.item]||0)+p.quantidade}), {});

  const items = Object.keys(demandaPorItem).map(item => {
    const qty = demandaPorItem[item];
    const ofertas = cotacoes.filter(c=>c.item===item);
    const ofertasCalc = ofertas.map(o=>{
      const subtotal = o.preco * qty;
      const desconto = subtotal * descontoPorVolume(qty);
      const subtotalComDesconto = subtotal - desconto;
      const pesoTotal = (o.pesoUnit || 0) * qty;
      const prazoPenal = o.prazoDias || 0;
      return {...o, qty, subtotal, desconto, subtotalComDesconto, pesoTotal, prazoPenal};
    });


    const melhor = ofertasCalc.reduce((best,o)=> !best || o.subtotalComDesconto < best.subtotalComDesconto ? o : best, null);
    return { item, qty, ofertas: ofertasCalc, escolha: melhor };
  });

  const pesoTotal = items.reduce((acc,it)=> acc + (it.escolha ? it.escolha.pesoTotal : 0), 0);
  const usarRateioPorValor = pesoTotal === 0;
  const somaValor = items.reduce((acc,it)=> acc + (it.escolha ? it.escolha.subtotalComDesconto : 0), 0);

  const itemsComFrete = items.map(it => {
    if (!it.escolha) return {...it, freteRateado:0, totalComFrete:0};
    let freteRateado = 0;
    if (usarRateioPorValor) {
      freteRateado = somaValor === 0 ? 0 : freteTotal * (it.escolha.subtotalComDesconto / somaValor);
    } else {
      freteRateado = pesoTotal === 0 ? 0 : freteTotal * (it.escolha.pesoTotal / pesoTotal);
    }
    const totalComFrete = it.escolha.subtotalComDesconto + freteRateado;
    return {...it, freteRateado: Number(freteRateado.toFixed(2)), totalComFrete: Number(totalComFrete.toFixed(2))};
  });

  const resumoPorAssociado = {};
  pedidos.forEach(p => {
    const itemInfo = itemsComFrete.find(i=>i.item===p.item);
    if (!itemInfo || !itemInfo.escolha) return;
    const proporcao = p.quantidade / itemInfo.qty;
    const custoItem = itemInfo.totalComFrete * proporcao;
    resumoPorAssociado[p.associado] = resumoPorAssociado[p.associado] || { total:0, itens:[] };
    resumoPorAssociado[p.associado].itens.push({ item: p.item, quantidade: p.quantidade, custo: Number(custoItem.toFixed(2))});
    resumoPorAssociado[p.associado].total += custoItem;
  });

  const resumoPorFornecedor = {};
  itemsComFrete.forEach(it => {
    const f = it.escolha ? it.escolha.fornecedor : 'N/A';
    if (!it.escolha) return;
    resumoPorFornecedor[f] = resumoPorFornecedor[f] || { total:0, itens:[] };
    resumoPorFornecedor[f].itens.push({ item: it.item, quantidade: it.qty, subtotal: it.escolha.subtotalComDesconto, freteRateado: it.freteRateado, total: it.totalComFrete });
    resumoPorFornecedor[f].total += it.totalComFrete;
  });

  return {
    itens: itemsComFrete,
    resumoPorAssociado,
    resumoPorFornecedor,
    invariantes: {
      totalFreteRateado: itemsComFrete.reduce((acc,i)=> acc + i.freteRateado, 0),
      freteTotal
    }
  };
};


const $input = document.getElementById('input');
const $process = document.getElementById('process');
const $output = document.getElementById('output');
const $sample = document.getElementById('sample');
const $clear = document.getElementById('clear');

$sample.addEventListener('click', ()=> {
  const example = {
    frete: 200,
    pedidos: [
      { associado:'Assoc A', item:'Parafuso M6', quantidade: 60 },
      { associado:'Assoc B', item:'Parafuso M6', quantidade: 30 },
      { associado:'Assoc A', item:'Porca M6', quantidade: 20 }
    ],
    cotacoes: [
      { fornecedor:'Forn A', item:'Parafuso M6', preco:2.5, pesoUnit:0.02, prazoDias:5, minPedido:10 },
      { fornecedor:'Forn B', item:'Parafuso M6', preco:2.4, pesoUnit:0.025, prazoDias:10, minPedido:50 },
      { fornecedor:'Forn C', item:'Porca M6', preco:1.1, pesoUnit:0.015, prazoDias:4, minPedido:5 }
    ]
  };
  $input.value = JSON.stringify(example, null, 2);
});

$clear.addEventListener('click', ()=> { $input.value=''; $output.innerHTML=''; });

$process.addEventListener('click', ()=> {
  try {
    const data = JSON.parse($input.value);
    const v = validarInput(data);
    if (!v.ok) { $output.innerHTML = '<div style="color:#a33">Erro: '+v.errors.join(', ')+'</div>'; return; }
    const out = consolidar(data);

    let html = '<h3>Itens escolhidos</h3><table><thead><tr><th>Item</th><th>Qtd</th><th>Fornecedor</th><th>Subtotal</th><th>Desconto</th><th>FreteRateado</th><th>Total</th></tr></thead><tbody>';
    html += out.itens.map(it=> {
      if (!it.escolha) return `<tr><td>${it.item}</td><td>${it.qty}</td><td>Nenhuma cotação</td><td>-</td><td>-</td><td>-</td><td>-</td></tr>`;
      return `<tr><td>${it.item}</td><td>${it.qty}</td><td>${it.escolha.fornecedor}</td><td>R$ ${it.escolha.subtotal.toFixed(2)}</td><td>R$ ${it.escolha.desconto.toFixed(2)}</td><td>R$ ${it.freteRateado.toFixed(2)}</td><td>R$ ${it.totalComFrete.toFixed(2)}</td></tr>`;
    }).join('');
    html += '</tbody></table>';

    html += '<h4>Resumo por associado</h4>';
    for (const [assoc,info] of Object.entries(out.resumoPorAssociado)) {
      html += `<div><strong>${assoc}</strong> - Total: R$ ${info.total.toFixed(2)}<ul>`;
      info.itens.forEach(i=> html += `<li>${i.item} x${i.quantidade} — R$ ${i.custo.toFixed(2)}</li>`);
      html += '</ul></div>';
    }

    html += '<h4>Invariantes</h4><pre>'+JSON.stringify(out.invariantes, null, 2)+'</pre>';

    $output.innerHTML = html;

  } catch(e) {
    $output.innerHTML = '<div style="color:#a33">Erro: ' + (e.message || e) + '</div>';
  }
});
