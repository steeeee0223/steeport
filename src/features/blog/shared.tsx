export const gridBackground =
  'bg-[linear-gradient(#94a3b80a_1px,transparent_1px),linear-gradient(90deg,#94a3b80a_1px,transparent_1px)] bg-size-[24px_24px]'

export function Brand() {
  return (
    <>
      <img
        src="/favicon.svg"
        alt=""
        width="22"
        height="22"
        className="shrink-0"
      />
      <a className="font-semibold hover:text-cyan-300" href="/">
        Steeport
      </a>
      <span aria-hidden="true" className="text-slate-600">
        /
      </span>
    </>
  )
}
