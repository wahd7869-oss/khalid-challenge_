const store = globalThis.__ordersStore || (globalThis.__ordersStore = new Map());

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const qs = event.queryStringParameters || {};
  const id = qs.id;
  const stage = qs.stage || 'form_submitted';

  if (!id) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing id' })
    };
  }

  const order = store.get(id);
  if (!order) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        stage,
        stageStatus: 'pending',
        status: 'pending',
        completed: false
      })
    };
  }

  const stages = order.stages || {
    form_submitted: 'pending',
    code1_submitted: 'pending',
    code2_submitted: 'pending'
  };

  const stageStatus = stages[stage] || 'pending';
  const completed = stages.code2_submitted === 'approved';

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      stage,
      stageStatus,
      status: order.status || 'pending',
      stages,
      completed,
      finalMessage: completed
        ? 'تم تأكيد الطلب بنجاح، المرجو التحديث في الفيسبوك.'
        : null
    })
  };
};
