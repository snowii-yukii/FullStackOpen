import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, test, expect, vi } from 'vitest'
import Blog from './Blog'

describe('<Blog />', () => {
  const blog = {
    id: '123',
    title: 'Component testing is done with react-testing-library',
    author: 'Tester Person',
    url: 'https://example.com/testing',
    likes: 7,
    user: {
      id: 'u1',
      username: 'tester',
      name: 'Tester Person',
    },
  }

  test('5.13: renders title and author, but not url or likes by default', () => {
    const { container } = render(<Blog blog={blog} />)

    expect(
      screen.getByText(/Component testing is done with react-testing-library/)
    ).toBeInTheDocument()
    expect(screen.getByText(/Tester Person/)).toBeInTheDocument()

    expect(container.querySelector('.blogDetails')).toBeNull()
    expect(screen.queryByText('https://example.com/testing')).toBeNull()
    expect(screen.queryByText(/likes 7/)).toBeNull()
  })

  test('5.14: shows url and likes when view button is clicked', async () => {
    const user = userEvent.setup()
    const { container } = render(<Blog blog={blog} />)

    const viewButton = screen.getByRole('button', { name: 'view' })
    await user.click(viewButton)

    expect(container.querySelector('.blogDetails')).not.toBeNull()
    expect(screen.getByText('https://example.com/testing')).toBeInTheDocument()
    expect(screen.getByText(/likes 7/)).toBeInTheDocument()
  })

  test('5.15: calls like event handler twice when clicked twice', async () => {
    const user = userEvent.setup()
    const mockHandler = vi.fn()

    render(<Blog blog={blog} handleLike={mockHandler} />)

    await user.click(screen.getByRole('button', { name: 'view' }))
    const likeButton = screen.getByRole('button', { name: 'like' })

    await user.click(likeButton)
    await user.click(likeButton)

    expect(mockHandler).toHaveBeenCalledTimes(2)
  })
})