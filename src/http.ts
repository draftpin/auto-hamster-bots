import { DEV } from "./DEV.js"
import { IBotAnswers } from "./interfaces.js"
import { dbg, err } from "./utils.js"
import process from 'node:process'

export class ApiService {
    private scriptUrl = process.env.SCRIPT_URL || ''
    private answerUrl = process.env.ANSWER_URL || ''

    private scriptBuffer = ''
    private answers: IBotAnswers = {}
    private apiKey = process.env.API_KEY || ''
    constructor() {}

    #getFetchArgs({ timeout = 10000 } = {}) {
        return { 
            signal: AbortSignal.timeout( timeout ),
            headers: {
                'GBOT-API-Key': this.apiKey,
            },
        }
    }

    async #httpRequest(url: string, args = {}) {
        const hourDayStamp = DEV ? Date.now() : (new Date).getDay() + '-' + (new Date).getHours()
        // const hourDayStamp = Date.now()
        const response = await fetch(url + '?ts=' + hourDayStamp, {
            ...this.#getFetchArgs(),
            ...args,
        })
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
        }
        return response
    }
    
    public async getUserScript() {
        if (this.scriptBuffer) return this.scriptBuffer
        if (this.apiKey) {
            dbg('API_KEY:', this.apiKey.slice(0, 4) + '*****' + this.apiKey.slice(-4)) // Выводим часть API_KEY
        }
        const maxTries = 10
        for (let tries = 1; tries <= maxTries; tries++) {
            dbg(`#${tries}/${maxTries} Получение скрипта...`)
            try {
                const response = await this.#httpRequest(this.scriptUrl)
                const data = await response.text()
                // dbg(`GET ${url} -`, data.length) // Выводим данные
                if (data.length > 0) {
                    this.scriptBuffer = data
                    return this.scriptBuffer
                } else {
                    throw new Error('_EMPTY_RESPONSE')
                }
            } catch (e) {
                err(`Ошибка при получении скрипта:`, e)
            }
        }
    } 

    public async queryUrlAnswers() {
        try {
            const response = await this.#httpRequest(this.answerUrl)
            const jsonData = await response.json() // Парсим JSON
            dbg(jsonData) // Выводим данные
            return jsonData
        } catch (e) {
            err('Ошибка при получении данных:', e) // Обработка ошибок
            return {}
        }
    }
    public async getAnswers(project = '', question = '') {
        if (!Object.keys(this.answers).length) {
            const newAnswers = await this.queryUrlAnswers()
            if (Object.keys(newAnswers).length) {
                Object.assign(this.answers, newAnswers)
            }
        }
        if (!project || !Object.keys(this.answers).length) return this.answers
        if (!question) return this.answers[project]
        return this.answers[project][question]
    }
}