import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TokensPage from './TokensPage'

describe('TokensPage', () => {
  it('menampilkan swatch, skala font, spacing, dan radius', () => {
    render(<TokensPage />)
    expect(
      screen.getByRole('heading', { name: /design tokens/i }),
    ).toBeInTheDocument()
    expect(screen.getAllByTestId('swatch').length).toBeGreaterThan(30)
    expect(screen.getByText('--teal-700')).toBeInTheDocument()
    expect(screen.getByText('--c-expense')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Tipografi' }),
    ).toBeInTheDocument()
    expect(screen.getByText('--r-full')).toBeInTheDocument()
  })
})
