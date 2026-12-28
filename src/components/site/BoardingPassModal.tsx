import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import QRCode from "qrcode"
import { Download, Share2, X } from "lucide-react"
import { EVENTS, FACTION_META, FESTIVAL, type FactionId } from "@/content/algorhythm"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"
import { formatLaunchCountdown } from "@/components/ui/CountdownTimer"

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function drawRealQrCode(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
  fg: string,
  bg: string,
) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" })
  const count = qr.modules.size
  const pad = 10
  const inner = size - pad * 2
  const cell = inner / count

  ctx.fillStyle = bg
  ctx.fillRect(x, y, size, size)

  ctx.fillStyle = fg
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.modules.get(r, c)) {
        ctx.fillRect(
          x + pad + c * cell,
          y + pad + r * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        )
      }
    }
  }
}

export default function BoardingPassModal() {
  const { passModalOpen, closePassModal, faction, setFaction, passEventId } = useSiteExperience()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pilotName, setPilotName] = useState("")
  const [squadName, setSquadName] = useState("")
  const [eventId, setEventId] = useState(passEventId || "1")
  const [shareNote, setShareNote] = useState<string | null>(null)

  useEffect(() => {
    if (passEventId) setEventId(passEventId)
  }, [passEventId])

  useEffect(() => {
    if (!passModalOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePassModal()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [passModalOpen, closePassModal])

  const selectedEvent = useMemo(
    () => EVENTS.find((e) => e.id === eventId) ?? EVENTS[0],
    [eventId],
  )
  const factionMeta = FACTION_META[faction]

  const passCode = useMemo(() => {
    const h = hashSeed(`${pilotName}-${squadName}-${selectedEvent.id}-${faction}`)
    return `ALG27-${String((h % 9000) + 1000)}`
  }, [pilotName, squadName, selectedEvent.id, faction])

  useEffect(() => {
    if (!passModalOpen) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const W = 900
    const H = 1200
    canvas.width = W
    canvas.height = H

    ctx.fillStyle = "#050505"
    ctx.fillRect(0, 0, W, H)

    const grad = ctx.createRadialGradient(W * 0.82, H * 0.2, 20, W * 0.82, H * 0.2, 420)
    grad.addColorStop(0, `${factionMeta.hex}44`)
    grad.addColorStop(0.55, `${factionMeta.hex}12`)
    grad.addColorStop(1, "rgba(5,5,5,0)")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    let st = 424242
    for (let i = 0; i < 110; i++) {
      st = (st * 1664525 + 1013904223) >>> 0
      const sx = st % W
      st = (st * 1664525 + 1013904223) >>> 0
      const sy = st % H
      ctx.fillStyle = `rgba(243,239,230,${0.12 + (i % 5) * 0.1})`
      ctx.fillRect(sx, sy, 1.8, 1.8)
    }

    ctx.strokeStyle = "rgba(243,239,230,0.22)"
    ctx.lineWidth = 1.5
    ctx.strokeRect(42, 42, W - 84, H - 84)

    ctx.fillStyle = factionMeta.hex
    ctx.font = "500 18px 'JetBrains Mono', monospace"
    ctx.fillText("CREW BOARDING PASS · VIT MUMBAI", 84, 114)

    ctx.fillStyle = "#F3EFE6"
    ctx.font = "800 56px 'Syne', sans-serif"
    ctx.fillText("ALGORHYTHM", 84, 192)

    const tMinus = formatLaunchCountdown()
    ctx.fillStyle = "rgba(243,239,230,0.68)"
    ctx.font = "400 17px 'JetBrains Mono', monospace"
    ctx.fillText(`${FESTIVAL.dateLabel.toUpperCase()} · ${tMinus}`, 84, 232)

    ctx.strokeStyle = "rgba(243,239,230,0.16)"
    ctx.beginPath()
    ctx.moveTo(84, 276)
    ctx.lineTo(W - 84, 276)
    ctx.stroke()

    ctx.strokeStyle = `${factionMeta.hex}66`
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(W - 160, 174, 52, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = "#F3EFE6"
    ctx.beginPath()
    ctx.arc(W - 160, 174, 5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = "rgba(243,239,230,0.52)"
    ctx.font = "500 16px 'JetBrains Mono', monospace"
    ctx.fillText("PILOT / PARTICIPANT", 84, 344)

    ctx.fillStyle = "#FFFFFF"
    ctx.font = "700 44px 'Plus Jakarta Sans', sans-serif"
    ctx.fillText((pilotName.trim() || "CREW MEMBER").toUpperCase().slice(0, 22), 84, 404)

    ctx.fillStyle = "rgba(243,239,230,0.52)"
    ctx.font = "500 16px 'JetBrains Mono', monospace"
    ctx.fillText("SQUAD CALLSIGN", 84, 486)
    ctx.fillText("ALLEGIANCE", 470, 486)

    ctx.fillStyle = "#F3EFE6"
    ctx.font = "600 30px 'Plus Jakarta Sans', sans-serif"
    ctx.fillText((squadName.trim() || "SOLO").toUpperCase().slice(0, 16), 84, 532)

    ctx.fillStyle = factionMeta.hex
    ctx.fillText(factionMeta.name.toUpperCase(), 470, 532)

    ctx.strokeStyle = "rgba(243,239,230,0.16)"
    ctx.beginPath()
    ctx.moveTo(84, 586)
    ctx.lineTo(W - 84, 586)
    ctx.stroke()

    ctx.fillStyle = "rgba(243,239,230,0.52)"
    ctx.font = "500 16px 'JetBrains Mono', monospace"
    ctx.fillText("ASSIGNED MISSION", 84, 646)

    ctx.fillStyle = "#FFFFFF"
    ctx.font = "700 42px 'Plus Jakarta Sans', sans-serif"
    ctx.fillText(selectedEvent.name.toUpperCase(), 84, 704)

    ctx.fillStyle = "rgba(243,239,230,0.72)"
    ctx.font = "400 20px 'Plus Jakarta Sans', sans-serif"
    ctx.fillText(`${selectedEvent.format} · VIT MUMBAI`, 84, 748)

    ctx.setLineDash([8, 10])
    ctx.strokeStyle = "rgba(243,239,230,0.22)"
    ctx.beginPath()
    ctx.moveTo(84, 834)
    ctx.lineTo(W - 84, 834)
    ctx.stroke()
    ctx.setLineDash([])

    drawRealQrCode(ctx, selectedEvent.formUrl, 84, 876, 224, "#050505", "#F3EFE6")

    ctx.fillStyle = "rgba(243,239,230,0.52)"
    ctx.font = "500 16px 'JetBrains Mono', monospace"
    ctx.fillText("BOARDING PASS ID", 344, 922)

    ctx.fillStyle = factionMeta.hex
    ctx.font = "700 38px 'JetBrains Mono', monospace"
    ctx.fillText(passCode, 344, 972)

    ctx.fillStyle = "rgba(243,239,230,0.68)"
    ctx.font = "400 16px 'JetBrains Mono', monospace"
    ctx.fillText("SCAN QR TO OPEN REGISTRATION", 344, 1022)
    ctx.fillText("LAUNCH: 28 JAN 2027 · 09:00 IST", 344, 1056)
    ctx.fillText("IG: @TECHNICAL_COUNCIL.VIT", 344, 1090)
  }, [passModalOpen, pilotName, squadName, selectedEvent, faction, factionMeta, passCode])

  const downloadPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    spaceAudio.onUi("tick")
    const link = document.createElement("a")
    link.download = `ALGORHYTHM-2027-PASS-${passCode}.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
    setShareNote("Pass downloaded as PNG.")
  }

  const shareOrDownload = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    spaceAudio.onUi("tick")

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    )

    if (blob && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      const file = new File([blob], `ALGORHYTHM-2027-PASS-${passCode}.png`, { type: "image/png" })
      try {
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `ALGORHYTHM 2027 · ${selectedEvent.name}`,
            text: `Crew Boarding Pass ${passCode} — ${selectedEvent.name} at VIT Mumbai (28 Jan 2027).`,
            files: [file],
          })
          setShareNote("Shared via device sheet.")
          return
        }
      } catch {
        // Fall through cleanly to PNG download
      }
    }
    downloadPng()
  }

  return (
    <AnimatePresence>
      {passModalOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Crew Boarding Pass Generator"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closePassModal}
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#050505] p-5" style={{ backgroundColor: "rgba(5, 5, 5, 0.96)" }} /* BOARDING_PASS_OPAQUE_V1 */
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-4xl grid-cols-1 gap-8 border-y border-starlight/16 py-8 md:grid-cols-12 md:items-center"
          >
            <button
              type="button"
              onClick={closePassModal}
              aria-label="Close"
              className="font-mono-hud absolute right-0 top-4 inline-flex min-h-10 items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-starlight/75 hover:text-starlight"
            >
              <X className="h-4 w-4" /> Close
            </button>

            <div className="space-y-5 md:col-span-6">
              <div>
                <span className="font-mono-hud text-[11px] uppercase tracking-[0.26em] text-stellar">
                  Crew Identity Terminal
                </span>
                <h3 className="font-cinema mt-2 text-2xl font-extralight text-starlight sm:text-3xl">
                  Mint your <strong className="font-bold text-white">Boarding Pass</strong>
                </h3>
                <p className="mt-2 text-sm text-starlight/75">
                  Includes a scannable QR to the official registration form and live T-minus stamp.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="pass-name" className="font-mono-hud block text-[11px] uppercase tracking-[0.2em] text-starlight/65">
                    Pilot Name
                  </label>
                  <input
                    id="pass-name"
                    type="text"
                    placeholder="Enter your name"
                    value={pilotName}
                    onChange={(e) => setPilotName(e.target.value)}
                    maxLength={24}
                    className="mt-1.5 w-full border-b border-starlight/30 bg-transparent py-2 text-[15px] text-starlight outline-none focus:border-stellar"
                  />
                </div>

                <div>
                  <label htmlFor="pass-squad" className="font-mono-hud block text-[11px] uppercase tracking-[0.2em] text-starlight/65">
                    Squad Callsign
                  </label>
                  <input
                    id="pass-squad"
                    type="text"
                    placeholder="e.g. ORION-07"
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    maxLength={18}
                    className="mt-1.5 w-full border-b border-starlight/30 bg-transparent py-2 text-[15px] text-starlight outline-none focus:border-stellar"
                  />
                </div>

                <div>
                  <label htmlFor="pass-event" className="font-mono-hud block text-[11px] uppercase tracking-[0.2em] text-starlight/65">
                    Mission
                  </label>
                  <select
                    id="pass-event"
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    className="mt-1.5 w-full border-b border-starlight/30 bg-[#050505] py-2 text-[15px] text-starlight outline-none focus:border-stellar"
                  >
                    {EVENTS.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="font-mono-hud block text-[11px] uppercase tracking-[0.2em] text-starlight/65">
                    Allegiance
                  </span>
                  <div className="mt-2 flex flex-wrap gap-5">
                    {(["rebel", "empire", "neutral"] as FactionId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFaction(id)}
                        className={`font-mono-hud min-h-9 border-b pb-1 text-[11px] uppercase tracking-[0.18em] transition ${
                          faction === id
                            ? "border-stellar text-starlight"
                            : "border-transparent text-starlight/65 hover:text-starlight"
                        }`}
                      >
                        {FACTION_META[id].name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => void shareOrDownload()}
                  className="font-mono-hud inline-flex min-h-12 items-center gap-2 bg-starlight px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight"
                >
                  <Share2 className="h-4 w-4" />
                  Share / Save Pass
                </button>

                <button
                  type="button"
                  onClick={downloadPng}
                  className="cinema-link font-mono-hud text-xs uppercase tracking-[0.2em]"
                >
                  <Download className="h-4 w-4 text-stellar" />
                  <span>Download PNG</span>
                </button>
              </div>

              {shareNote && (
                <p className="font-mono-hud text-[11px] uppercase tracking-[0.16em] text-stellar">
                  {shareNote}
                </p>
              )}
            </div>

            <div className="flex justify-center md:col-span-6">
              <canvas
                ref={canvasRef}
                className="max-h-[66dvh] w-auto max-w-full border border-starlight/16 shadow-2xl"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
