export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  const { id } = req.query || {};
  if (!id) {
    return res.status(400).json({ status: 'error', message: 'Missing transaction id' });
  }

  try {
    const response = await fetch(
      `https://pagamento-processador.org.ua/gateway/v1/transaction/${encodeURIComponent(String(id))}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key':
            process.env.PINGUPAG_API_KEY ||
            'pingupag_sk_f548e17f15056ce3a0cb0bd3ee1834090783f14e70a1423493a39132cdb95722',
        },
      }
    );

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Erro ao consultar status do pagamento.',
    });
  }
}
