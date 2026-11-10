import api from '../api/client'

let countriesPromise = null

export function fetchCountries() {
  if (!countriesPromise) {
    countriesPromise = api
      .get('/countries')
      .then((res) => res.data)
      .catch((err) => {
        countriesPromise = null
        throw err
      })
  }
  return countriesPromise
}