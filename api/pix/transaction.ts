export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  try {
    const response = await fetch('https://pagamento-processador.org.ua/gateway/v1/transaction', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key':
          process.env.PINGUPAG_API_KEY ||
          'pingupag_sk_f548e17f15056ce3a0cb0bd3ee1834090783f14e70a1423493a39132cdb95722',
      },
      body: JSON.stringify(req.body),
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Erro ao conectar com o gateway.',
    });
  }
}
