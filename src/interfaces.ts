import { devices } from "playwright"

export type TClaimButton = ([ string, IBotClaimOpts ] | string)[] | string
export interface IUserConfig {
  userName?: string
  proxy?: string
  includeBots?: string[],
  excludeBots?: string[],
  deviceName?: keyof typeof devices
  group?: string | string[]
}

export interface IPlayBot {
  group?: 'all' | 'optional'
  name?: string
  answers?: IBotAnswers
  tgTitle: string
  tgSelector?: string
  tgLink: string | string[]
  tgALink?: string
  tgRefLink?: string
  tgStartButtons?: string[]
  tgStartButtonsRole?: 'button' | 'link'
  tgStartTries?: number
  optional?: boolean
  startElem?: string
  balanceElem?: string
  minerElem?: string
  removeElems?: string[]
  actionsDelay?: number
  badText?: string[]
  closePopup?: string
  closeModal?: string | string[]
  claimButton?: TClaimButton
  startDelay?: number
  screenShot?: string
  // claimDone?: Function
  claimDone?: string | Function
  enterBots?: boolean
  tasks?: IBotTask[]
  evaluate?: Function,
  evaluateTimeout?: number,
  evaluateArgs?: Object
}

export interface IBotAnswers {
  [projects: string]: {
    [answers: string]: string | number
  }
}

export interface IGBots {
  [botName: string]: IPlayBot
}

export interface IStringKeyBoolean {
  [key: string]: boolean
}

export type TTaskEnterButton = [ string, IBotTaskEnterOpts ]

export interface IBotTaskEnterOpts {
  required?: boolean
  last?: boolean
}

export interface IBotClickOpts {
  timeout?: number
  exact?: boolean 
  last?: boolean 
  log?: boolean
}

export interface IBotClaimOpts {
  // random?: boolean
  last?: boolean
  noCheckDisabled?: boolean
  required?: boolean
  claimTimeout?: number
  claimAfterTimeout?: number
  claimNotVisible?: boolean
  claimDone?: string | Function
  inputType?: 'text' | 'button'
  maxTries?: number
  removeElems?: string[]
}

export type TTypeAnswer = [ string, string ]

export interface IBotTask {
  taskEnter: (TTaskEnterButton | string)[]
  closePopup?: string
  waitFor?: string
  waitForTimeout?: number
  taskCard?: string
  taskChangeTeam?: {
    wantTeamName?: string
    teamNameElem: string
    inTeam: string
    enterTeam: TClaimButton
    leaveTeam: TClaimButton
  }
  removeElems?: string[],
  claimButton: TClaimButton
  // claimDone?: string
  taskAnswer?: TTypeAnswer
  closeTask?: string[] | string
}



