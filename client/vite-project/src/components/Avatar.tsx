type AvatarProps = {
  src: string | null
  name: string
  size?: number
}

// Zdjęcie użytkownika, a gdy go brak — pierwsza litera nazwy
export function Avatar({ src, name, size = 40 }: AvatarProps) {
  const style = { width: size, height: size, fontSize: size * 0.42 }

  return src
    ? <img className="avatar" src={src} alt="" style={style} />
    : <span className="avatar" style={style} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
}
