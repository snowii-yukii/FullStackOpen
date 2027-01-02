import { useState } from 'react'

const BlogForm = ({ createBlog }) => {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [url, setUrl] = useState('')
  const [isVisible, setIsVisible] = useState(false)

  const addBlog = (event) => {
    event.preventDefault()

    createBlog({
      title,
      author,
      url,
    })

    setIsVisible(false)
    setTitle('')
    setAuthor('')
    setUrl('')
  }

  return (
    <div>
      {!isVisible && (
        <button type="button" onClick={() => setIsVisible(true)}>
          create new blog
        </button>
      )}
      {isVisible && (
        <form onSubmit={addBlog}>
          <div>
            title:
            <input
              type="text"
              value={title}
              name="Title"
              onChange={({ target }) => setTitle(target.value)}
            />
          </div>
          <div>
            author:
            <input
              type="text"
              value={author}
              name="Author"
              onChange={({ target }) => setAuthor(target.value)}
            />
          </div>
          <div>
            url:
            <input
              type="text"
              value={url}
              name="Url"
              onChange={({ target }) => setUrl(target.value)}
            />
          </div>
          <button type="submit">create</button>
          <button type="button" onClick={() => setIsVisible(false)}>
            cancel
          </button>
        </form>
      )}
    </div>
  )
}

export default BlogForm