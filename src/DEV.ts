import process from 'node:process'

export const DEV = process.argv[2] === 'dev'
