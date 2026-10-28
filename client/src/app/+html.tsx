import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import React, { type PropsWithChildren } from "react";

/**
 * Root HTML for the static web build.
 *
 * This file only runs in Node while exporting, so it cannot touch the DOM. The
 * Apple-specific tags make the site behave as a standalone app when it is added
 * to the iOS Home Screen; the manifest covers Android/desktop installation.
 */
export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } =
    useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta name="theme-color" content="#0C0B0F" />
        <meta
          name="description"
          content="Telo — messages and group chats."
        />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="Telo" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="manifest" href="/manifest.json" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html:
              "html,body{background-color:#0C0B0F;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}body{overflow:hidden}",
          }}
        />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
