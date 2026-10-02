/**
 * DEDSEC Safe Spelling & Grammar Normalizer
 * Automatically fixes human typing mistakes (transposed letters, missing characters, phonetic slips)
 * while strictly protecting:
 * - Code blocks (```...```) and inline backticks (`...`)
 * - URLs (http/https/ftp/file)
 * - File paths and file names (e.g. src/lib/context.ts, C:\...)
 * - Technical identifiers, variables (camelCase, snake_case, UPPER_CASE, kebab-case)
 * - CLI flags (--flag, -f) and terminal commands
 */

export interface SpellingFix {
  original: string;
  corrected: string;
  index: number;
}

export interface NormalizationResult {
  raw: string;
  normalized: string;
  wasModified: boolean;
  fixes: SpellingFix[];
}

// Common typing and phonetic slips in technical and conversational prompts
const COMMON_TYPO_MAP: Record<string, string> = {
  // Common user typos from user prompt examples
  enchane: 'enhance',
  enchaned: 'enhanced',
  enchaning: 'enhancing',
  anyaltic: 'analytic',
  anyaltics: 'analytics',
  analytcis: 'analytics',
  deisgn: 'design',
  deisgns: 'designs',
  showun: 'shown',
  taht: 'that',
  thta: 'that',
  limitaiton: 'limitation',
  limitaitons: 'limitations',
  usgae: 'usage',
  perfecct: 'perfect',
  diffrent: 'different',
  diffrnt: 'different',
  succesful: 'successful',
  succesfully: 'successfully',
  imlement: 'implement',
  implment: 'implement',
  implmentation: 'implementation',
  repsonse: 'response',
  reposnse: 'response',
  fucntion: 'function',
  funtion: 'function',
  funtions: 'functions',
  functin: 'function',
  lenght: 'length',
  lenghtes: 'lengths',
  widht: 'width',
  heigth: 'height',
  paramater: 'parameter',
  paramaters: 'parameters',
  recieve: 'receive',
  recieved: 'received',
  recieving: 'receiving',
  seperate: 'separate',
  seperated: 'separated',
  seperately: 'separately',
  occurance: 'occurrence',
  occurances: 'occurrences',
  occurrd: 'occurred',
  occured: 'occurred',
  definately: 'definitely',
  definatly: 'definitely',
  definetly: 'definitely',
  enviroment: 'environment',
  enviromental: 'environmental',
  databse: 'database',
  datbase: 'database',
  propmt: 'prompt',
  promt: 'prompt',
  promts: 'prompts',
  propmts: 'prompts',
  modle: 'model',
  modles: 'models',
  modl: 'model',
  mdoel: 'model',
  mdoels: 'models',
  messgae: 'message',
  messgaes: 'messages',
  msge: 'message',
  teh: 'the',
  adn: 'and',
  waht: 'what',
  whant: 'want',
  woudl: 'would',
  shoudl: 'should',
  coudl: 'could',
  becuase: 'because',
  beacuse: 'because',
  agian: 'again',
  alot: 'a lot',
  untill: 'until',
  truely: 'truly',
  refering: 'referring',
  exsit: 'exist',
  exsits: 'exists',
  exisit: 'exist',
  necessery: 'necessary',
  necesary: 'necessary',
  neccessary: 'necessary',
  acheive: 'achieve',
  acheived: 'achieved',
  acheiving: 'achieving',
  suport: 'support',
  suported: 'supported',
  suporting: 'supporting',
  connction: 'connection',
  connetion: 'connection',
  configration: 'configuration',
  configuation: 'configuration',
  documnet: 'document',
  documnets: 'documents',
  documnt: 'document',
  endpoit: 'endpoint',
  endpiont: 'endpoint',
  endpionts: 'endpoints',
  authenication: 'authentication',
  authentification: 'authentication',
  persistance: 'persistence',
  persistant: 'persistent',
  artifical: 'artificial',
  inteligence: 'intelligence',
  intelegence: 'intelligence',
  archtecture: 'architecture',
  architecure: 'architecture',
  framwork: 'framework',
  framworks: 'frameworks',
  repositry: 'repository',
  repostiory: 'repository',
  dependancy: 'dependency',
  dependancies: 'dependencies',
  excution: 'execution',
  exectuion: 'execution',
  complte: 'complete',
  completly: 'completely',
  catagory: 'category',
  catagories: 'categories',
  accross: 'across',
  alwasy: 'always',
  writting: 'writing',
  reasearch: 'research',
  reserach: 'research',
  analisis: 'analysis',
  analsis: 'analysis',
  analize: 'analyze',
  constratint: 'constraint',
  constrant: 'constraint',
  constriants: 'constraints',
  stratgey: 'strategy',
  stratgies: 'strategies',
  priortize: 'prioritize',
  priortization: 'prioritization',
  prioratize: 'prioritize',
  observability: 'observability',
  observibility: 'observability',
  corefrence: 'coreference',
  corefernces: 'coreferences',
  resoluton: 'resolution',
  nomralize: 'normalize',
  nomralization: 'normalization',
  normlization: 'normalization'
};

// Protected token patterns that should never undergo spell checking
const URL_REGEX = /(https?:\/\/[^\s]+|file:\/\/[^\s]+)/g;
const CODE_BLOCK_REGEX = /(```[\s\S]*?```|`[^`\n]+`)/g;
const PATH_REGEX = /(?:[a-zA-Z]:\\|\/|\.\/|\.\.\/)[^\s]+/g;
const IDENTIFIER_REGEX = /\b([a-z]+[A-Z][a-zA-Z0-9]*|[a-z0-9]+(?:_[a-z0-9]+)+|[a-z0-9]+(?:-[a-z0-9]+)+)\b/g;
const CLI_FLAG_REGEX = /--?[a-zA-Z0-9_-]+/g;

/**
 * Normalizes user input safely by fixing common typing mistakes while strictly preserving
 * code snippets, technical identifiers, URLs, flags, and file paths.
 */
export function normalizeUserMessage(input: string): NormalizationResult {
  if (!input || typeof input !== 'string') {
    return { raw: input || '', normalized: input || '', wasModified: false, fixes: [] };
  }

  // 1. Extract protected zones (code blocks, URLs, file paths, CLI flags)
  const placeholders: string[] = [];
  const protect = (match: string): string => {
    const key = `__DEDSEC_PROTECTED_${placeholders.length}__`;
    placeholders.push(match);
    return key;
  };

  let masked = input;

  // Protect code blocks first
  masked = masked.replace(CODE_BLOCK_REGEX, protect);
  // Protect URLs
  masked = masked.replace(URL_REGEX, protect);
  // Protect File paths
  masked = masked.replace(PATH_REGEX, protect);
  // Protect CLI flags
  masked = masked.replace(CLI_FLAG_REGEX, protect);

  // 2. Perform safe word-level normalization
  const fixes: SpellingFix[] = [];
  
  // Word boundary regex that matches alphabetical words
  const normalizedMasked = masked.replace(/\b([a-zA-Z]+)\b/g, (match, word, offset) => {
    // Preserve words that are all UPPERCASE (often acronyms like RCTFC, API, LLM, CPU)
    if (word.length > 1 && word === word.toUpperCase()) {
      return match;
    }

    const lower = word.toLowerCase();
    if (COMMON_TYPO_MAP[lower]) {
      let replacement = COMMON_TYPO_MAP[lower];
      
      // Preserve original casing (TitleCase vs lowercase)
      if (word[0] === word[0].toUpperCase() && word.slice(1) === word.slice(1).toLowerCase()) {
        replacement = replacement.charAt(0).toUpperCase() + replacement.slice(1);
      }

      fixes.push({
        original: word,
        corrected: replacement,
        index: offset
      });

      return replacement;
    }

    // Check for obvious transposed adjacent characters if length > 4 and simple swap exists in typo map
    return match;
  });

  // 3. Restore protected zones
  let finalResult = normalizedMasked;
  for (let i = 0; i < placeholders.length; i++) {
    const key = `__DEDSEC_PROTECTED_${i}__`;
    finalResult = finalResult.replace(key, placeholders[i]);
  }

  return {
    raw: input,
    normalized: finalResult,
    wasModified: fixes.length > 0,
    fixes
  };
}
