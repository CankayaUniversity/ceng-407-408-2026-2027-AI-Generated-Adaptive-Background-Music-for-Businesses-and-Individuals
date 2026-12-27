const names = [
  'Anthropic',
  'Claude',
  'DeepSeek',
  'ElevenLabs',
  'FLUX',
  'LLM',
  'Lyria',
  'OpenAI',
  'Qwen',
]

const englishWords = [
  'API',
  'cache',
  'database',
  'GPU',
  'inference',
  'job',
  'model',
  'prompt',
  'seed',
  'server',
  'storage',
  'timeout',
  'token',
  'vision',
  'worker',
]

const turkishWords = ['komut', 'sunucu', 'veritabanı', 'önbellek']

export const forbiddenNames = new RegExp(`(?<![\\p{L}\\d])(${names.join('|')})(?!\\p{L})`, 'iu')

export const forbiddenWords = [
  forbiddenNames,
  new RegExp(`(?<![\\p{L}\\d])(${englishWords.join('|')})s?(?![\\p{L}\\d])`, 'iu'),
  new RegExp(`(?<!\\p{L})(${turkishWords.join('|')})`, 'iu'),
]
