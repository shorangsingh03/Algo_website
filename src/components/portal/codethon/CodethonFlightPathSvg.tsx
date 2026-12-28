import { memo } from "react"
import { motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"

export const CodethonFlightPathSvg = memo(function CodethonFlightPathSvg({
  liteMode,
}: {
  liteMode: boolean
}) {
  const drawDur = scaledSec(0.35, liteMode)
  return (
    <div className="mt-3 hidden sm:block" aria-hidden="true">
      <svg viewBox="0 0 900 58" className="h-auto w-full max-w-[920px]">
        <motion.line
          x1="40"
          y1="26"
          x2="860"
          y2="26"
          stroke="rgba(56,189,248,0.55)"
          strokeWidth="1.8"
          strokeDasharray="820"
          initial={{ strokeDashoffset: 820 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: drawDur, ease: MOTION_EASE.in }}
        />
        {[
          { x: 40, code: "STAGE 01", sub: "ONLINE PPT (₹0)", color: "#38BDF8" },
          { x: 450, code: "STAGE 02", sub: "8-HR BUILD SPRINT", color: "#4FD1C5" },
          { x: 860, code: "STAGE 03", sub: "FINAL LIVE DEMO", color: "#E8B35A" },
        ].map((node, idx) => (
          <motion.g
            key={node.code}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: scaledSec(0.22, liteMode),
              delay: scaledSec(0.08 * idx, liteMode),
            }}
          >
            <circle cx={node.x} cy="26" r="9" fill="#050505" stroke={node.color} strokeWidth="2" />
            <circle cx={node.x} cy="26" r="3" fill={node.color} />
            <text
              x={node.x}
              y="11"
              textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
              fill={node.color}
              fontSize="10.5"
              fontFamily="monospace"
              letterSpacing="1.8"
              fontWeight="600"
            >
              {node.code}
            </text>
            <text
              x={node.x}
              y="50"
              textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
              fill="rgba(243,239,230,0.9)"
              fontSize="10.5"
              fontFamily="monospace"
              letterSpacing="1.4"
            >
              {node.sub}
            </text>
          </motion.g>
        ))}
      </svg>
    </div>
  )
})
