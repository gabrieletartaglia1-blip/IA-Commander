/** Vite mette il codice del worker dentro il bundle: serve all'app desktop, che apre la pagina da file://. */
declare module '*?worker&inline' {
  const WorkerClass: new (options?: { name?: string }) => Worker;
  export default WorkerClass;
}
