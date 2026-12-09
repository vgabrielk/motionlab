// MotionLab · configuração única da oferta (preços, páginas e checkouts).
// A LP, a biblioteca e o e-mail de acesso leem daqui. Troque os links "checkout"
// pelos links de cada produto na Wiapy depois de criá-los.
window.MOTIONLAB_OFERTA = {
  // API de acesso (Supabase). Precisa devolver { token, email, nome, pacotes: [...] }.
  api: "https://doxfpqvathnxlrwzjhvi.supabase.co/functions/v1/motionlab",
  // Checkout principal (produto + order-bumps marcados lá dentro).
  checkout: "https://pay.wiapy.com/gpN4YetYIm1",
  suporte: "https://wa.me/5581996485413",
  pacotes: [
    { id: "videos",      principal: true, pagina: "biblioteca.html",       rotulo: "Estilos de Vídeo", qtd: 128, preco: 14.90, de: 97.00,
      titulo: "Biblioteca MotionLab · 128 Estilos de Vídeo para Canal Dark",
      resumo: "128 estilos de vídeo com prompt pronto para transformar qualquer roteiro em vídeo.", zip: "downloads/motionlab-estilos-video.zip", checkout: "" },
    { id: "motions",     pagina: "bump-motions.html",     rotulo: "Motions Prontos", qtd: 120, preco: 19.90, de: 47.00,
      titulo: "120 Motions Prontos em Remotion",
      resumo: "Vídeo de referência + código-fonte + prompt. Cole no Claude, troque a marca e renderize.", checkout: "" },
    { id: "pesquisa",    pagina: "bump-pesquisa.html",    rotulo: "Pesquisa", qtd: 4,  preco: 12.90, de: 27.00,
      titulo: "4 Skills de Pesquisa & Mineração de Nichos",
      resumo: "Ache temas virais dos últimos 30 dias e nichos de canal dark antes da concorrência.", zip: "downloads/bump-pesquisa.zip", checkout: "" },
    { id: "design",      pagina: "bump-design.html",      rotulo: "Design", qtd: 26, preco: 9.90, de: 27.00,
      titulo: "26 Elementos de Design Animados",
      resumo: "Botões, menus, alertas, odômetros e tabelas com movimento próprio.", zip: "downloads/bump-design.zip", checkout: "" },
    { id: "programacao", pagina: "bump-programacao.html", rotulo: "Programação", qtd: 6, preco: 9.90, de: 27.00,
      titulo: "6 Skills de Programação & Automação",
      resumo: "Memória de IA, criação de skills, auditoria e fluxos avançados.", zip: "downloads/bump-programacao.zip", checkout: "" },
    { id: "criacao",     pagina: "bump-criacao.html",     rotulo: "Criação", qtd: 4, preco: 7.90, de: 19.90,
      titulo: "4 Skills de Criação & Renderização",
      resumo: "Humanizer, HyperFrames, Impeccable e Remotion configurados.", zip: "downloads/bump-criacao.zip", checkout: "" }
  ]
};
window.MOTIONLAB_OFERTA.brl = function (v) { return "R$ " + Number(v).toFixed(2).replace(".", ","); };
