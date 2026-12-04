export const gBot = { 
	logPrefix: 'Puppeteer worker'
}

export const capitalize = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s
export const getRandomInRange = (min: number, max: number) => max > min ? Math.floor(Math.random() * (max - min + 1)) + min : Math.floor(min)

export function getHostName(url: string) {
    return new URL(url).hostname
}

export const waitMs = (ms: number) => new Promise((resolve) => setTimeout(() => resolve(ms), ms))
export const str2arr = (str: string | string[] = '', { delimiter = '', trim = false } = {}) => {
	if (!Array.isArray(str)) str = delimiter ? str.split(delimiter) : [ str ]
	return trim ? str.map(s => s.trim()).filter(s => s) : str
}

export const tme2weba = (link: string) => tme2web(link, 'a')
export const tme2web = (link: string, mode = 'k') => {
	// https://t.me/DuckChain_bot/quack?startapp=MxIql1LH
	// => 
	// https://web.telegram.org/a/#?tgaddr=tg%3A%2F%2Fresolve%3Fdomain%3DDuckChain_bot%26appname%3Dquack%26startapp%3DMxIql1LH
	const prefix = `https://web.telegram.org/${mode}/#?tgaddr=`
	const params = link.replace('https://', '').replace('t.me/', '').replace('/', '&appname=').replace('?', '&')

	const slashes = mode === 'a' ? '//' : ''
	return prefix + encodeURIComponent(`tg:${slashes}resolve?domain=` + params)
}

export const findNumInStr = (str: string): string => str.replaceAll('\n', ' ').split(' ').filter(a => !isNaN(parseFloat(a))).join('') || ''
export function price2num(str: string, findNum = true) {
	if (!str || typeof str !== 'string') return
	str = str.trim()
	if (findNum) str = findNumInStr(str)
	let multiplier = 1
	switch (str.slice(-1)) {
	  case 'K': multiplier = 1000; break
	  case 'M': multiplier = 1000_000; break
	  case 'B': multiplier = 1000_000_000; break
	  case 'T': multiplier = 1000_000_000_000; break
	}
	return parseFloat(str.replace(/[^0-9.]/g, '')) * multiplier
}
  
export const getScriptRoot = () => import.meta.dirname.replace(/[\\/]?(node_modules|src)[\\/]?.*/, '') 

function getFuncName(stackId = 0) {
    function extractFuncFromLine(line: string) {
      return line.trim().split(' ')[1]
    }
    const ignoreFunc = ['err', 'dbg', 'log', 'wrn', 'cb', 'jso' ]
    const errorStack = new Error().stack!.split('\n').slice(2)
    // logger.info(errorStack)
    if (!stackId) {
      	for (const line of errorStack) {
        	let funcName = extractFuncFromLine(line)
        	if (!funcName) {
          		continue
        	}
        	const dotPos = funcName.indexOf('.')
        	if (dotPos > 0) {
          		funcName = funcName.slice(dotPos + 1)
        	}
        	if (ignoreFunc.includes(funcName.slice(0, 3))) {
          		continue
        	}

			if (['resolve', 'new', '<anonymous>'].includes(funcName)) {
				funcName = line.slice(line.lastIndexOf('/') + 1 || line.lastIndexOf('\\') + 1, line.lastIndexOf(':'))
        	}
        	return funcName
      	}
    }
   	return extractFuncFromLine(errorStack[stackId])
}
function getLogPrefix() { return `${(new Date).toLocaleTimeString()} %c[${gBot.logPrefix}]` }
export function log(...data: any) { return console.info(`${getLogPrefix()}`, 'color: blue', ...data) }
export function dbg(...data: any) { return console.info(`${getLogPrefix()}[${getFuncName()}]`, 'color: blue', ...data) }
export function wrn(...data: any) { return console.warn(`${getLogPrefix()}[${getFuncName()}]`, 'color: orange', ...data) }
export function err(...data: any) { return console.error(`${getLogPrefix()}[${getFuncName()}]`, 'color: purple', ...data) }

