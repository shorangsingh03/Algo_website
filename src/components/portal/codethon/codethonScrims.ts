// Black-tinted feathered scrims for CODE-A-THON Text V2.
// Alpha is strictly bounded to [0.35, 0.60] with zero hard edges and zero light/grey fills.

export type CodethonScrimRegion =
  | "heroStack"
  | "heroReadout"
  | "domainsStage"
  | "domainsBriefing"
  | "engineeringStage"
  | "engineeringBeamGuard"
  | "missionHeader"
  | "missionTrack"
  | "sprintCorner"
  | "protocolsPrizes"
  | "protocolsConduct"
  | "hangarStage"
  | "hangarViewport"

export const CODETHON_V2_SCRIMS: Record<CodethonScrimRegion, string> = {
  heroStack:
    "radial-gradient(ellipse 68% 64% at 50% 56%, rgba(5, 5, 5, 0.58) 0%, rgba(5, 5, 5, 0.40) 56%, rgba(5, 5, 5, 0) 100%)",
  heroReadout:
    "radial-gradient(ellipse 92% 84% at 72% 50%, rgba(5, 5, 5, 0.56) 0%, rgba(5, 5, 5, 0.38) 58%, rgba(5, 5, 5, 0) 100%)",
  domainsStage:
    "radial-gradient(ellipse 88% 78% at 48% 52%, rgba(5, 5, 5, 0.54) 0%, rgba(5, 5, 5, 0.38) 62%, rgba(5, 5, 5, 0) 100%)",
  domainsBriefing:
    "radial-gradient(ellipse 92% 86% at 50% 50%, rgba(5, 5, 5, 0.58) 0%, rgba(5, 5, 5, 0.40) 64%, rgba(5, 5, 5, 0) 100%)",
  engineeringStage:
    "radial-gradient(ellipse 78% 74% at 50% 52%, rgba(5, 5, 5, 0.60) 0%, rgba(5, 5, 5, 0.44) 58%, rgba(5, 5, 5, 0) 100%)",
  engineeringBeamGuard:
    "radial-gradient(ellipse 94% 88% at 50% 50%, rgba(5, 5, 5, 0.58) 0%, rgba(5, 5, 5, 0.38) 64%, rgba(5, 5, 5, 0) 100%)",
  missionHeader:
    "radial-gradient(ellipse 92% 88% at 24% 36%, rgba(5, 5, 5, 0.56) 0%, rgba(5, 5, 5, 0.36) 60%, rgba(5, 5, 5, 0) 100%)",
  missionTrack:
    "linear-gradient(to top, rgba(5, 5, 5, 0.60) 0%, rgba(5, 5, 5, 0.52) 60%, rgba(5, 5, 5, 0.36) 84%, rgba(5, 5, 5, 0) 100%)",
  sprintCorner:
    "radial-gradient(ellipse 84% 78% at 72% 46%, rgba(5, 5, 5, 0.58) 0%, rgba(5, 5, 5, 0.38) 62%, rgba(5, 5, 5, 0) 100%)",
  protocolsPrizes:
    "radial-gradient(ellipse 92% 86% at 44% 50%, rgba(5, 5, 5, 0.56) 0%, rgba(5, 5, 5, 0.38) 64%, rgba(5, 5, 5, 0) 100%)",
  protocolsConduct:
    "radial-gradient(ellipse 94% 90% at 50% 50%, rgba(5, 5, 5, 0.60) 0%, rgba(5, 5, 5, 0.44) 68%, rgba(5, 5, 5, 0) 100%)",
  hangarStage:
    "radial-gradient(ellipse 72% 66% at 50% 50%, rgba(5, 5, 5, 0.52) 0%, rgba(5, 5, 5, 0.35) 56%, rgba(5, 5, 5, 0) 100%)",
  hangarViewport:
    "radial-gradient(ellipse 92% 86% at 50% 50%, rgba(5, 5, 5, 0.58) 0%, rgba(5, 5, 5, 0.42) 66%, rgba(5, 5, 5, 0) 100%)",
}
