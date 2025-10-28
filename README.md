# Compras Coletivas - Cotação Consolidada
Alunos: Davi Jefferson Chiquetti e Marcus André Geacomo Demarchi

@Davi-jc
@MarcuseDemarchi

Entradas: objeto JSON com campos: pedidos (array {associado, item, quantidade}), cotacoes (array {fornecedor, item, preco, pesoUnit, prazoDias, minPedido}), frete (numero - frete total a ratear).

Exemplo de entrada:
{
  "frete": 200,
  "pedidos": [
    {
      "associado": "Assoc A",
      "item": "Parafuso M6",
      "quantidade": 60
    },
    {
      "associado": "Assoc B",
      "item": "Parafuso M6",
      "quantidade": 30
    },
    {
      "associado": "Assoc A",
      "item": "Porca M6",
      "quantidade": 20
    }
  ],
  "cotacoes": [
    {
      "fornecedor": "Forn A",
      "item": "Parafuso M6",
      "preco": 2.5,
      "pesoUnit": 0.02,
      "prazoDias": 5,
      "minPedido": 10
    },
    {
      "fornecedor": "Forn B",
      "item": "Parafuso M6",
      "preco": 2.4,
      "pesoUnit": 0.025,
      "prazoDias": 10,
      "minPedido": 50
    },
    {
      "fornecedor": "Forn C",
      "item": "Porca M6",
      "preco": 1.1,
      "pesoUnit": 0.015,
      "prazoDias": 4,
      "minPedido": 5
    }
  ]
}


Regras: melhor fornecedor escolhido por menor subtotal após desconto por volume; desconto progressivo por quantidade; frete rateado por peso (ou por valor se peso zero); rateio total igual ao frete global.

Saídas: resumo por associado, por fornecedor, e invariantes demonstrando totalFreteRateado == freteTotal e desconto ≤ subtotal.

Como executar: abrir index.html no navegador e colar o JSON de entrada (botão Exemplo pré-carrega um exemplo).
