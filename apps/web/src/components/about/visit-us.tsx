"use client";

import {
  Clock,
  Mail,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { StoreMap } from "@/components/about/store-map";
import type { PublicStoreSettings } from "@/lib/store-settings";
import {
  formatStoreAddress,
  resolveMapsDirectionsUrl,
  resolveMapsEmbedUrl,
} from "@/lib/store-settings";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function VisitUs({ settings }: { settings: PublicStoreSettings }) {
  const reduceMotion = useReducedMotion();

  const storeName = settings.storeName?.trim() || "ONE OF A KIND FASHION";
  const phone = settings.phone;
  const email = settings.email;
  const openingHours = settings.openingHours?.trim() || "";
  const addressLines = [
    settings.addressLine1,
    [
      [settings.city, settings.province].filter(Boolean).join(", "),
      settings.postalCode,
    ]
      .filter(Boolean)
      .join(" ") + (settings.country ? `, ${settings.country}` : ""),
  ];
  const fullAddress = formatStoreAddress(settings);
  const embedUrl = resolveMapsEmbedUrl(settings);
  const directionsUrl = resolveMapsDirectionsUrl(settings);

  const contactItems = [
    {
      key: "address",
      icon: MapPin,
      label: "Address",
      href: directionsUrl,
      external: true,
      content: (
        <>
          <span className="block font-medium text-[#003F2D]">{storeName}</span>
          {addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </>
      ),
    },
    {
      key: "phone",
      icon: Phone,
      label: "Phone",
      href: telHref(phone),
      external: false,
      content: phone,
    },
    {
      key: "email",
      icon: Mail,
      label: "Email",
      href: `mailto:${email}`,
      external: false,
      content: email,
    },
    ...(openingHours
      ? [
          {
            key: "hours",
            icon: Clock,
            label: "Hours",
            href: null as string | null,
            external: false,
            content: openingHours,
          },
        ]
      : []),
  ];

  return (
    <section aria-labelledby="visit-us-heading" className="w-full">
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)] lg:gap-12 xl:gap-14">
        {/* Left: contact */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B88A30]">
            Our location
          </p>
          <h2
            id="visit-us-heading"
            className="mt-3 font-serif text-[2rem] leading-tight tracking-[-0.02em] text-[#003F2D] sm:text-[2.35rem]"
          >
            Visit Our Boutique
          </h2>
          <motion.span
            aria-hidden
            className="mt-4 block h-px w-14 origin-left bg-[#B88A30]"
            initial={reduceMotion ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{
              duration: reduceMotion ? 0 : 0.5,
              delay: reduceMotion ? 0 : 0.12,
              ease,
            }}
          />
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#333333]">
            Discover our collection of traditional clothing, elegant bridal wear
            and jewellery at our Edmonton boutique.
          </p>

          <ul className="mt-8 space-y-5">
            {contactItems.map((item, index) => {
              const Icon = item.icon;
              const body = (
                <>
                  <Icon
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#003F2D]"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  <span className="min-w-0 text-[14px] leading-relaxed text-[#333333]">
                    <span className="sr-only">{item.label}: </span>
                    {item.content}
                  </span>
                </>
              );

              return (
                <motion.li
                  key={item.key}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : 0.08 + index * 0.07,
                    ease,
                  }}
                >
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className={cn(
                        "flex items-start gap-3 transition-colors duration-300",
                        "hover:text-[#003F2D]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F6F0]",
                        item.key === "email" && "break-all sm:break-words"
                      )}
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="flex items-start gap-3">{body}</div>
                  )}
                </motion.li>
              );
            })}
          </ul>

          <motion.div
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{
              duration: reduceMotion ? 0 : 0.4,
              delay: reduceMotion ? 0 : 0.28,
              ease,
            }}
          >
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group inline-flex h-12 items-center justify-center gap-2 bg-[#003F2D] px-6",
                "text-[11px] font-semibold uppercase tracking-[0.16em] text-white",
                "transition-colors duration-300 hover:bg-[#0B513B]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F6F0]",
                "w-full sm:w-auto"
              )}
            >
              <Navigation
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-[3px] motion-reduce:transform-none"
                strokeWidth={1.6}
                aria-hidden
              />
              Get Directions
            </a>
            <a
              href={telHref(phone)}
              className={cn(
                "inline-flex h-12 items-center justify-center gap-2 border border-[#003F2D] bg-transparent px-6",
                "text-[11px] font-semibold uppercase tracking-[0.16em] text-[#003F2D]",
                "transition-colors duration-300 hover:bg-[#003F2D] hover:text-white",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F6F0]",
                "w-full sm:w-auto"
              )}
            >
              <Phone className="h-4 w-4" strokeWidth={1.6} aria-hidden />
              Call Us
            </a>
          </motion.div>
        </motion.div>

        {/* Right: map — load eagerly (coords embed); skeleton until ready */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.15, margin: "120px 0px" }}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
            ease,
          }}
          className="w-full"
        >
          <StoreMap
            title={`Map showing ${storeName} at ${fullAddress}`}
            embedUrl={embedUrl}
            directionsUrl={directionsUrl}
          />
        </motion.div>
      </div>
    </section>
  );
}
