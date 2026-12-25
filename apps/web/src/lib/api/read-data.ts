import { forbidden, notFound, redirect } from 'next/navigation'

import { loginAddress } from '../addresses'

import { ApiProblem, hasCode } from './problem'

type Answer<Data> = Promise<{ data?: Data }>

const statusesOfWrongAddress = [404, 422]

export async function readData<Data>(answer: Answer<Data>): Promise<Data> {
  const { data } = await answer

  if (data === undefined) {
    throw new TypeError('The answer has no content')
  }

  return data
}

export async function readPageData<Data>(answer: Answer<Data>): Promise<Data> {
  try {
    return await readData(answer)
  } catch (error) {
    if (hasCode(error, 'blocked')) {
      redirect(loginAddress)
    }

    if (error instanceof ApiProblem && error.status === 403) {
      forbidden()
    }

    if (error instanceof ApiProblem && statusesOfWrongAddress.includes(error.status)) {
      notFound()
    }

    throw error
  }
}
