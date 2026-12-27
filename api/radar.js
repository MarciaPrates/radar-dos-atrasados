export default async function handler(req, res) {

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, s-maxage=60");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const fontes = {
    rio: "https://www.radardobicho.com.br/atrasados/pt-rio",
    look: "https://www.radardobicho.com.br/atrasados/look-goias",
    nacional: "https://www.radardobicho.com.br/atrasados/nacional"
  };

  const loteria = String(req.query.loteria || "").toLowerCase();

  if (!fontes[loteria]) {
    return res.status(400).json({
      sucesso: false,
      erro: "Loteria inválida"
    });
  }

  try {

    const resposta = await fetch(fontes[loteria], {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "text/html"
      },
      signal: AbortSignal.timeout(15000)
    });

    if (!resposta.ok) {
      throw new Error("Radar respondeu: " + resposta.status);
    }

    const html = await resposta.text();

    return res.status(200).json({
      sucesso: true,
      loteria,
      atualizado: new Date().toISOString(),
      html
    });

  } catch (erro) {

    return res.status(502).json({
      sucesso: false,
      erro: erro.message
    });

  }
}
