import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, test, expect, vi } from 'vitest'
import BlogForm from './BlogForm'

describe('<BlogForm />', () => {
  test('5.16: calls createBlog with the right details on submit', async () => {
    const user = userEvent.setup()
    const createBlog = vi.fn()

    const { container } = render(<BlogForm createBlog={createBlog} />)

    // Open the form if your BlogForm hides it behind "create new blog"
    const openButton = screen.queryByRole('button', { name: 'create new blog' })
    if (openButton) {
      await user.click(openButton)
    }

    const titleInput = container.querySelector('input[name="Title"]')
    const authorInput = container.querySelector('input[name="Author"]')
    const urlInput = container.querySelector('input[name="Url"]')
    const createButton = screen.getByRole('button', { name: 'create' })

    await user.type(titleInput, 'Testing forms in React')
    await user.type(authorInput, 'Ada Lovelace')
    await user.type(urlInput, 'https://example.com/forms')
    await user.click(createButton)

    expect(createBlog).toHaveBeenCalledTimes(1)
    expect(createBlog).toHaveBeenCalledWith({
      title: 'Testing forms in React',
      author: 'Ada Lovelace',
      url: 'https://example.com/forms',
    })
  })
})