const glados = async () => {
  const cookie = process.env.GLADOS
  if (!cookie) return ['Checkin Skipped', 'Missing GLADOS cookie']

  const ua =
    process.env.GLADOS_UA ||
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0'

  try {
    const headers = {
      cookie,
      referer: 'https://glados.cloud/console/checkin',
      'user-agent': ua,
    }

    const checkin = await fetch('https://glados.cloud/api/user/checkin', {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{"token":"glados.cloud"}',
    }).then((r) => r.json())

    const msg = String(checkin?.message ?? '')
    const code = checkin?.code
    const reason = String(checkin?.reason ?? '')

    if (
      code === 6 ||
      /bot\s*check-?in\s*is\s*not\s*allowed/i.test(msg) ||
      /automated\s*check-?in\s*detected/i.test(msg) ||
      reason === 'turnstile'
    ) {
      return [
        'Checkin Blocked',
        'GLaDOS 拒绝了本次签到（风控/人机验证）',
        `message: ${msg}`,
        `code: ${code}${reason ? `, reason: ${reason}` : ''}`,
        '建议改用住宅 IP 运行，或确认 UA 与登录设备一致',
      ]
    }

    if (/device[- ]?mismatch/i.test(msg)) {
      return [
        'Checkin Blocked',
        'GLaDOS 判定登录设备不匹配',
        `message: ${msg}`,
        `code: ${code}`,
        '请用登录 GLaDOS 的浏览器 UA 设置 GLADOS_UA',
      ]
    }

    if (code !== 0 && code !== undefined && !/checkin|success|ok/i.test(msg)) {
      return ['Checkin Failed', `message: ${msg}`, `code: ${code}`]
    }

    const status = await fetch('https://glados.cloud/api/user/status', {
      method: 'GET',
      headers,
    }).then((r) => r.json())

    return [
      'Checkin OK',
      `message: ${msg}`,
      `Left Days ${Number(status?.data?.leftDays)}`,
    ]
  } catch (error) {
    return [
      'Checkin Error',
      `${error}`,
      `<${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}>`,
    ]
  }
}
