import { NextRequest, NextResponse } from 'next/server'
import { JSONPath } from 'jsonpath-plus'
import { isLocalStorageMode } from '@/lib/config'
import { AssertionEngine } from '@/lib/assertion-engine'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const taskId = formData.get('taskId') as string
    const assertionStr = formData.get('assertion') as string
    const localStorageFile = formData.get('localStorageDump') as File
    const modelResponse = formData.get('modelResponse') as string

    if (!taskId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 })
    }

    if (!assertionStr) {
      return NextResponse.json({ error: 'assertion is required' }, { status: 400 })
    }

    let assertion
    try {
      assertion = JSON.parse(assertionStr)
    } catch (error) {
      return NextResponse.json({ error: 'Invalid assertion JSON' }, { status: 400 })
    }

    const startTime = performance.now()

    // Initialize the assertion engine
    const assertionEngine = new AssertionEngine()

    // Handle LLM_RUBRIC_JUDGE assertions (no localStorage needed)
    if (assertion.operator === 'LLM_RUBRIC_JUDGE') {
      if (!modelResponse) {
        return NextResponse.json({ error: 'modelResponse is required for LLM_RUBRIC_JUDGE assertions' }, { status: 400 })
      }

      try {
        // For LLM assertions, we pass the modelResponse as the localStorage data
        const result = await assertionEngine.execute({
          operator: assertion.operator,
          path: assertion.path,
          expectation: assertion.expected,
          options: assertion.options
        }, { modelResponse })

        const executionTime = performance.now() - startTime

        return NextResponse.json({
          result: result.result === 'match' ? 'pass' : 'fail',
          actual: result.actual,
          expected: assertion.expected,
          operator: assertion.operator,
          executionTime: Math.round(executionTime * 100) / 100,
          score: result.score,
          details: result.details,
          error: result.error
        })
      } catch (error) {
        const executionTime = performance.now() - startTime
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'

        return NextResponse.json({
          result: 'fail',
          actual: null,
          expected: assertion.expected,
          operator: assertion.operator,
          executionTime: Math.round(executionTime * 100) / 100,
          error: errorMessage
        })
      }
    }

    // Handle other assertion types that need localStorage data
    if (!localStorageFile) {
      return NextResponse.json({ error: 'localStorageDump is required for non-LLM assertions' }, { status: 400 })
    }

    // Read and parse the localStorage file
    const localStorageText = await localStorageFile.text()
    let localStorageData
    try {
      localStorageData = JSON.parse(localStorageText)
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON in localStorageDump file' }, { status: 400 })
    }

    // In localStorage mode, we expect the data to be in appState format
    if (isLocalStorageMode() && localStorageData.appState) {
      localStorageData = localStorageData.appState
    } else if (isLocalStorageMode() && localStorageData.jiraState) {
      // Direct jiraState format
      localStorageData = localStorageData
    }

    try {
      // Use the AssertionEngine to execute the assertion
      const result = await assertionEngine.execute({
        operator: assertion.operator,
        path: assertion.path,
        expectation: assertion.expected,
        options: assertion.options
      }, localStorageData)

      const executionTime = performance.now() - startTime

      return NextResponse.json({
        result: result.result === 'match' ? 'pass' : 'fail',
        actual: result.actual,
        expected: assertion.expected,
        operator: assertion.operator,
        executionTime: Math.round(executionTime * 100) / 100,
        score: result.score,
        details: result.details,
        error: result.error
      })

    } catch (error) {
      const executionTime = performance.now() - startTime
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'

      return NextResponse.json({
        result: 'fail',
        actual: null,
        expected: assertion.expected,
        operator: assertion.operator,
        executionTime: Math.round(executionTime * 100) / 100,
        error: errorMessage
      })
    }

  } catch (error) {
    return NextResponse.json({
      result: 'fail',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 })
  }
}
