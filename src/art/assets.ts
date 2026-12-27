// Vite serves ordinary files. The optional single-file export provides blob URLs.
export function modelURL(name:string) {
  const embedded=(window as Window & {mrModels?:Record<string,string>}).mrModels;
  return embedded?.[name] ?? './models/'+name;
}
