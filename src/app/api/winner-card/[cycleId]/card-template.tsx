import React from "react";
import type { CSSProperties } from "react";

const h = (type: keyof React.ReactHTML, style: CSSProperties, children?: React.ReactNode, props: Record<string, unknown> = {}) =>
  React.createElement(type, { style, ...props }, children);

export function WinnerCardTemplate({
  logoDataUri,
  avatarDataUri,
  initials,
  fullName,
  matric,
  level,
  projectTitle,
  tagline,
  techStack,
  voteCount,
  cycleLabel,
  month,
  year,
}: {
  logoDataUri: string | null;
  avatarDataUri: string | null;
  initials: string;
  fullName: string;
  matric: string;
  level: string;
  projectTitle: string;
  tagline: string;
  techStack: string[];
  voteCount: number;
  cycleLabel: string;
  month: string;
  year: number;
}) {
  return h(
    "div",
    {
      width: "1200px", height: "675px",
      display: "flex", flexDirection: "column",
      background: "linear-gradient(135deg, #000000 0%, #0A0908 55%, #131008 100%)",
      padding: "44px 56px",
      fontFamily: "sans-serif",
      position: "relative",
    },
    [
      // Gold accent frame
      h("div", {
        position: "absolute", top: 0, left: 0, right: 0, height: "6px",
        background: "linear-gradient(90deg, #B08D2E 0%, #F0D57A 50%, #B08D2E 100%)",
      }),

      // Header row
      h("div", {
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: "36px",
      }, [
        h("div", { display: "flex", alignItems: "center", gap: "18px" }, [
          logoDataUri
            ? h("img", { width: "64px", height: "64px", borderRadius: "32px" }, undefined, { src: logoDataUri })
            : h("div", { width: "64px", height: "64px", borderRadius: "32px", background: "#262626" }),
          h("div", { display: "flex", flexDirection: "column", gap: "6px" }, [
            h("div", {
              color: "#FFFFFF", fontSize: "22px", fontWeight: 700, letterSpacing: "4px",
              textTransform: "uppercase",
            }, "ASENS FUTA"),
            h("div", { color: "#A1A1AA", fontSize: "15px", letterSpacing: "2px" },
              "Association of Software Engineering Students"),
          ]),
        ]),
        h("div", {
          color: "#F0D57A", fontSize: "17px", fontWeight: 600, letterSpacing: "3px",
          textTransform: "uppercase", border: "1px solid rgba(240,213,122,0.4)",
          borderRadius: "999px", padding: "10px 22px",
        }, cycleLabel),
      ]),

      // Winner row
      h("div", { display: "flex", alignItems: "center", gap: "36px", flex: "1" }, [
        avatarDataUri
          ? h("img", { width: "170px", height: "170px", borderRadius: "85px", border: "3px solid #F0D57A" }, undefined, { src: avatarDataUri })
          : h("div", {
              width: "170px", height: "170px", borderRadius: "85px",
              background: "#1F1F1F", border: "3px solid #F0D57A",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#F0D57A", fontSize: "58px", fontWeight: 700,
            }, initials),
        h("div", { display: "flex", flexDirection: "column", gap: "12px" }, [
          h("div", {
            color: "#F0D57A", fontSize: "19px", fontWeight: 700, letterSpacing: "5px",
            textTransform: "uppercase",
          }, "Builder of the Week"),
          h("div", { color: "#FFFFFF", fontSize: "58px", fontWeight: 800, lineHeight: "1.05" }, fullName),
          h("div", { color: "#A1A1AA", fontSize: "20px", letterSpacing: "2px" }, `${matric}  \u00B7  ${level}`),
          h("div", { display: "flex", alignItems: "center", gap: "14px", marginTop: "6px" }, [
            h("div", {
              color: "#0A0A0A", background: "#F4F4F5", fontSize: "20px", fontWeight: 700,
              borderRadius: "999px", padding: "8px 20px",
            }, `${voteCount} upvotes`),
          ]),
        ]),
      ]),

      // Project panel
      h("div", {
        display: "flex", flexDirection: "column", gap: "14px",
        background: "rgba(255,255,255,0.05)", border: "1px solid #262626",
        borderRadius: "20px", padding: "24px 30px", marginBottom: "8px",
      }, [
        h("div", { display: "flex", alignItems: "baseline", justifyContent: "space-between" }, [
          h("div", { color: "#FFFFFF", fontSize: "30px", fontWeight: 700 }, `"${projectTitle}"`),
          h("div", { color: "#A1A1AA", fontSize: "16px", letterSpacing: "2px" }, `${month} ${year}`),
        ]),
        h("div", { color: "#D4D4D8", fontSize: "20px" }, tagline),
        h("div", { display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "4px" },
          techStack.slice(0, 7).map((t) =>
            h("div", {
              color: "#E4E4E7", border: "1px solid #3F3F46", borderRadius: "999px",
              padding: "5px 14px", fontSize: "15px", letterSpacing: "1px",
            }, t)
          )
        ),
      ]),

      // Footer
      h("div", {
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginTop: "18px",
      }, [
        h("div", { color: "#71717A", fontSize: "16px", letterSpacing: "2px" },
          "Department of Software Engineering \u00B7 FUTA Chapter"),
        h("div", { color: "#F0D57A", fontSize: "16px", fontWeight: 700, letterSpacing: "3px" },
          "asens-showcase"),
      ]),
    ]
  );
}
