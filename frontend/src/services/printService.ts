export function printLabelFromHtml(labelHtml: string): Promise<boolean> {
  return new Promise((resolve) => {
    const printWindow = window.open("", "_blank", "width=500,height=300");

    if (!printWindow) {
      resolve(false);
      return;
    }

    const styles = Array.from(
      document.querySelectorAll('style, link[rel="stylesheet"]')
    )
      .map((node) => node.outerHTML)
      .join("\n");

    let resolved = false;

    const finish = (result: boolean) => {
      if (resolved) return;
      resolved = true;
      resolve(result);
    };

    const waitForImages = async () => {
      const images = Array.from(printWindow.document.images);

      await Promise.all(
        images.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return Promise.resolve();
          }

          return new Promise<void>((resolveImg) => {
            const done = () => resolveImg();

            img.onload = done;
            img.onerror = done;

            // fallback in case browser never fires load/error
            setTimeout(done, 1200);
          });
        })
      );
    };

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Print Label</title>
          ${styles}
          <style>
            @page {
              size: 82mm 38mm;
              margin: 0;
            }

            html, body {
              width: 82mm;
              height: 38mm;
              margin: 0;
              padding: 0;
              overflow: hidden;
              background: white;
            }

            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              display: flex;
              align-items: center;
              justify-content: center;
            }

            .print-root {
              width: 82mm;
              height: 38mm;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              background: white;
            }
          </style>
        </head>
        <body>
          <div class="print-root">${labelHtml}</div>
        </body>
      </html>
    `);
    printWindow.document.close();

    const doPrint = async () => {
      await waitForImages();

      printWindow.onafterprint = () => {
        try {
          printWindow.close();
        } catch {}
        finish(true);
      };

      printWindow.focus();
      printWindow.print();

      // fallback in case onafterprint does not fire properly
      setTimeout(() => {
        try {
          printWindow.close();
        } catch {}
        finish(true);
      }, 1500);
    };

    if (printWindow.document.readyState === "complete") {
      setTimeout(() => {
        void doPrint();
      }, 300);
    } else {
      printWindow.onload = () => {
        setTimeout(() => {
          void doPrint();
        }, 300);
      };
    }
  });
}