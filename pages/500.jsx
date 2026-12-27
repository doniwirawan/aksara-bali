import ErrorPage from '../components/ErrorPage'

export default function Page500(props) {
  return <ErrorPage {...props} code={500} />
}
