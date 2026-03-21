export function RatingStars({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating)
  const hasHalf = rating % 1 >= 0.5

  return (
    <div className="flex gap-x-[2px]">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 20 20"
          className={`size-3 ${
            i < fullStars
              ? 'fill-foreground'
              : i === fullStars && hasHalf
                ? 'fill-foreground/50'
                : 'fill-muted'
          }`}
        >
          <path d="M10.0024 15.9827L16.2622 19L14.5531 12.5059L19 6.88096H12.8148L10.0024 1L7.1899 6.88096H1L5.45167 12.5105L3.74716 19L10.0024 15.9827Z" />
        </svg>
      ))}
    </div>
  )
}
