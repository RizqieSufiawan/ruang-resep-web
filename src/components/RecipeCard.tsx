import { formatDuration, thumbnailUrl, type Recipe } from '../lib/recipeUtils'

interface Props {
  recipe: Recipe
  // true untuk kartu baris pertama (terlihat tanpa scroll): dimuat segera dan diprioritaskan.
  priority?: boolean
}

export default function RecipeCard({ recipe, priority = false }: Props) {
  const medium = thumbnailUrl(recipe.image, 'medium')
  const large = thumbnailUrl(recipe.image, 'large')
  // Kalau versi kecil tersedia, browser memilih ukuran sesuai lebar kartu.
  const srcSet = medium && large && medium !== large ? `${medium} 350w, ${large} 500w` : undefined

  return (
    <article className="card">
      {medium ? (
        <img
          className="card-img"
          src={medium}
          srcSet={srcSet}
          sizes="(max-width: 600px) 100vw, 300px"
          width={350}
          height={233}
          alt={recipe.name}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
      ) : (
        <div className="card-img card-img--empty">Tanpa gambar</div>
      )}
      <div className="card-body">
        <span className="badge">{recipe.category}</span>
        <h3>{recipe.name}</h3>
        <p className="card-desc">{recipe.description}</p>
        <ul className="card-meta">
          <li>⏱ {formatDuration(recipe.duration)}</li>
          <li>🍽 {recipe.servings} porsi</li>
          <li>📶 {recipe.difficulty}</li>
        </ul>
        <p className="card-author">oleh {recipe.author}</p>
      </div>
    </article>
  )
}
