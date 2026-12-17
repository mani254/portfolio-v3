"use client"

import { FormatedProject } from "@/app/projects/page"
import { getProjectColor } from "@/lib/utils"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef } from "react"
import ProjectContent from "./ProjectContent"

gsap.registerPlugin(ScrollTrigger)

interface Props {
  projects: FormatedProject[]
}

export default function ScrollingProjects({ projects }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const bgRef = useRef<HTMLDivElement>(null)

  const sectionRefs = useRef<HTMLDivElement[]>([])
  const imageBoxes = useRef<(HTMLAnchorElement | null)[]>([])
  const contentRefs = useRef<HTMLDivElement[]>([])

  // COLOR CHANGE (theme-aware)
  useEffect(() => {
    const applyThemeBoxColors = () => {
      imageBoxes.current.forEach((box, idx) => {
        if (box) {
          box.style.background = getProjectColor(idx).boxColor
        }
      })
    }
    applyThemeBoxColors()

    const ctx = gsap.context(() => {
      sectionRefs.current.forEach((el, index) => {
        if (!el) return

        ScrollTrigger.create({
          trigger: el,
          start: "top 50%",
          end: "bottom 50%",
          onEnter: () =>
            gsap.to(bgRef.current, {
              backgroundColor: getProjectColor(index).backgroundColor,
              duration: 0.35,
              overwrite: "auto",
            }),
          onEnterBack: () =>
            gsap.to(bgRef.current, {
              backgroundColor: getProjectColor(index).backgroundColor,
              duration: 0.35,
              overwrite: "auto",
            }),
          onLeave: () => {
            if (index === sectionRefs.current.length - 1) {
              gsap.to(bgRef.current, {
                backgroundColor: "transparent",
                duration: 0.35,
                overwrite: "auto",
              })
            }
          },
          onLeaveBack: () => {
            if (index === 0) {
              gsap.to(bgRef.current, {
                backgroundColor: "transparent",
                duration: 0.35,
                overwrite: "auto",
              })
            }
          },
        })
      })
    }, containerRef)

    const onThemeChange = () => {
      applyThemeBoxColors()
      if (bgRef.current) {
        bgRef.current.style.backgroundColor = "transparent"
      }
    }
    window.addEventListener("portfolio-theme-change", onThemeChange)

    return () => {
      ctx.revert()
      window.removeEventListener("portfolio-theme-change", onThemeChange)
    }
  }, [projects])


  // IMAGE ANIMATION (same as services)
  useEffect(() => {
    const ctx = gsap.context(() => {
      sectionRefs.current.forEach((el, index) => {
        const isLast = index === sectionRefs.current.length - 1
        const box = imageBoxes.current[index]
        if (!el || !box || isLast) return
        const imageWrapper = box.querySelector(".image-wrapper")
        if (!imageWrapper) return
        gsap.fromTo(
          imageWrapper,
          { y: "10px" },
          {
            y: "0px",
            scrollTrigger: {
              trigger: el,
              start: "top 70%",
              end: "top 20%",
              scrub: true
            }
          }
        )
        gsap.fromTo(
          box,
          { clipPath: "inset(0px 0px 0%)" },
          {
            clipPath: "inset(0px 0px 100%)",
            scrollTrigger: {
              trigger: el,
              start: "bottom 85%",
              end: "bottom 0%",
              scrub: true
            }
          }
        )
      })
    }, containerRef)
    return () => ctx.revert()
  }, [projects])


  // TEXT ANIMATION
  useEffect(() => {
    const ctx = gsap.context(() => {
      contentRefs.current.forEach((el) => {
        if (!el) return
        gsap.to(el, {
          y: -50,
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            end: "top 20%",
            scrub: true
          }
        })
      })
    }, containerRef)
    return () => ctx.revert()
  }, [projects])

  return (
    <div>
      <div ref={bgRef} className="w-full h-full fixed inset-0 -z-10 overflow-hidden" />
      <div
        ref={containerRef}
        className="flex relative container gap-5"
      >
        {/* LEFT IMAGE STACK */}
        <div className="w-[55%]">
          <div className="h-screen sticky top-0 flex items-center justify-center">
            <div className="w-full aspect-16/12 rounded-3xl relative overflow-hidden">
              {projects.map((project, index) => (
                <Link
                  key={project._id}
                  href={`/projects/${project.slug}`}
                  ref={(el) => { imageBoxes.current[index] = el }}
                  aria-label={`View ${project.title} project`}
                  className="w-full h-full absolute p-8 flex items-center justify-center cursor-pointer"
                  style={{
                    zIndex: projects.length - index,
                    background: getProjectColor(index, "dark").boxColor
                  }}
                >
                  <div className="image-wrapper relative w-full aspect-video rounded-2xl overflow-hidden shadow-xl border border-white/10">
                    <Image
                      src={project.mainImage}
                      alt={project.mainImageAlt || `${project.title} - Showcase preview`}
                      fill
                      sizes="(max-width: 1280px) 55vw, 680px"
                      unoptimized={
                        project.mainImage.includes("/api/media") ||
                        project.mainImage.startsWith("http://localhost")
                      }
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-black/5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT CONTENT */}
        <div className="w-[45%]">
          {projects.map((project, index) => (
            <div
              key={project._id}
              ref={(el) => { if (el) sectionRefs.current[index] = el }}
              className="flex items-center justify-center h-screen"
            >
              <div
                className="space-y-6 max-w-[380px]"
                ref={(el) => { if (el) contentRefs.current[index] = el }}
              >
                <ProjectContent project={project} index={index} />
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
