const store = globalThis.__ordersStore || (globalThis.__ordersStore = new Map());

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 200, body: 'OK' };
  }

  const BOT_TOKEN = process.env.BOT_TOKEN || '9293834726:AAG7Dideb-peFmKEKKSXr-IY-nATvFMkWuk';

  try {
    const update = JSON.parse(event.body || '{}');
    const cb = update.callback_query;
    if (!cb || !cb.data) {
      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    const parts = String(cb.data).split(':');
    const action = parts[0]; // approve أو reject
    const stage = parts[1];  // form_submitted / code1_submitted / code2_submitted
    const id = parts.slice(2).join(':');

    const prev = store.get(id) || {
      id,
      status: 'pending',
      stages: {
        form_submitted: 'pending',
        code1_submitted: 'pending',
        code2_submitted: 'pending'
      }
    };

    const nextState = action === 'approve' ? 'approved' : 'rejected';
    const stages = {
      form_submitted: prev.stages?.form_submitted || 'pending',
      code1_submitted: prev.stages?.code1_submitted || 'pending',
      code2_submitted: prev.stages?.code2_submitted || 'pending'
    };

    if (stage) {
      stages[stage] = nextState;
    }

    const finalStatus =
      nextState === 'rejected'
        ? 'rejected'
        : stage === 'code2_submitted'
          ? 'approved'
          : 'in_progress';

    const order = {
      ...prev,
      id,
      status: finalStatus,
      stages,
      updatedAt: Date.now()
    };
    store.set(id, order);

    const chatId = cb.message?.chat?.id;
    const messageId = cb.message?.message_id;
    const oldText = cb.message?.text || '';
    const badge = nextState === 'approved' ? '✅ تمت الموافقة' : '❌ تم الرفض';

    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: cb.id,
        text: badge,
        show_alert: false
      })
    });

    if (chatId && messageId) {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageText`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          text: `${oldText}\n\n${badge} على المرحلة: ${stage}`
        })
      });
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, id, stage, status: nextState }) };
  } catch (e) {
    return { statusCode: 200, body: JSON.stringify({ ok: false, error: e.message }) };
  }
};
