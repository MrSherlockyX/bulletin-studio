import React from 'react';
import type {
  BulletinTheme,
  BulletinWidget,
} from '@/types/bulletin';
import {
  WidgetHeader,
  fontWeightToCss,
  resolveTextStyle,
  type WidgetRendererProps,
} from './shared';

export function renderComment(
  widget: BulletinWidget,
  theme: BulletinTheme,
  props: WidgetRendererProps
) {
  const {
    mode,
    commentText = '',
    editingBy,
    onCommentChange,
    onCommentFocus,
    onCommentBlur,
  } = props;
  const maxChars = widget.config.maxChars ?? 500;
  const unlimitedChars = Boolean(widget.config.unlimitedChars);
  const placeholder =
    widget.config.placeholder ?? 'Escreva aqui os comentários e observações...';
  const teamLabel = widget.config.teamLabel ?? 'Equipe Técnica';

  const displayText =
    commentText ||
    (mode === 'editor'
      ? 'Espaço reservado para parecer técnico colaborativo na etapa de revisão.'
      : '');

  const titleCss = resolveTextStyle(
    widget.config.titleStyle,
    widget.config.textColor ?? theme.primaryColor,
    12,
    600
  );
  const labelCss = resolveTextStyle(
    widget.config.labelStyle,
    widget.config.accentColor ?? theme.accentColor,
    10,
    500
  );
  const bodyStyle: React.CSSProperties = {
    fontSize: widget.config.fontSize ?? 12,
    lineHeight: widget.config.lineHeight ?? 1.5,
    fontWeight: fontWeightToCss(widget.config.fontWeight) ?? 400,
    fontStyle: widget.config.fontItalic ? 'italic' : 'normal',
    textAlign: widget.config.textAlign ?? 'left',
    color: widget.config.textColor ?? '#1E293B',
  };

  return (
    <div className="flex h-full flex-col">
      {(widget.config.showHeader ?? true) && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            {widget.config.title && (
              <h3 className="truncate" style={titleCss}>
                {widget.config.title}
              </h3>
            )}
          </div>
          {teamLabel && (
            <span
              className="shrink-0 rounded-full px-2 py-0.5"
              style={{
                backgroundColor: `${widget.config.accentColor ?? theme.accentColor}15`,
                ...labelCss,
              }}
            >
              {teamLabel}
            </span>
          )}
        </div>
      )}

      {mode === 'review' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <textarea
            value={commentText}
            maxLength={unlimitedChars ? undefined : maxChars}
            placeholder={placeholder}
            onChange={(e) => onCommentChange?.(e.target.value)}
            onFocus={() => onCommentFocus?.()}
            onBlur={() => onCommentBlur?.()}
            style={bodyStyle}
            className="min-h-0 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50/60 p-2 outline-none focus:border-blue-500 focus:bg-white"
          />
          {(editingBy || !unlimitedChars) && (
            <div className="mt-1.5 flex items-center justify-between text-[10px]">
              <span className="font-medium text-amber-600">
                {editingBy ? `● ${editingBy} está digitando...` : ''}
              </span>
              {!unlimitedChars && (
                <span style={{ color: theme.neutralColor }}>
                  {commentText.length}/{maxChars}
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-2.5">
          <p className="min-h-0 flex-1 overflow-hidden whitespace-pre-wrap break-words" style={bodyStyle}>
            {displayText || placeholder}
          </p>
          {mode === 'editor' && !unlimitedChars && (
            <span className="mt-1 shrink-0 self-end text-[10px]" style={{ color: theme.neutralColor }}>
              Limite: {maxChars} caracteres
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function renderShape(widget: BulletinWidget, theme: BulletinTheme) {
  const kind = widget.config.shapeKind ?? 'rect';
  const accent = widget.config.accentColor ?? theme.accentColor;
  const showBorder = widget.config.showBorder ?? true;
  const fillColor = widget.config.transparentBackground
    ? 'transparent'
    : widget.config.backgroundColor ?? accent;
  const strokeColor = showBorder ? (widget.config.borderColor ?? accent) : 'none';
  const strokeWidth = showBorder ? 2.5 : 0;

  if (kind === 'line') {
    const lineThickness = Math.max(1, Math.min(40, widget.config.strokeWidth ?? 3));
    return (
      <div className="flex h-full w-full items-center">
        <div
          style={{
            width: '100%',
            height: `${lineThickness}px`,
            backgroundColor: widget.config.borderColor ?? accent,
            borderRadius: 9999,
          }}
        />
      </div>
    );
  }

  if (kind === 'circle') {
    const label = widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || '';
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="none">
          <ellipse
            cx="100"
            cy="100"
            rx="94"
            ry="94"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {label && (
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 text-center"
            style={{
              color: widget.config.textColor ?? theme.primaryColor,
              fontSize: widget.config.fontSize ?? 14,
              fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  if (kind === 'polygon') {
    const sides = Math.min(12, Math.max(3, Math.round(widget.config.polygonSides ?? 6)));
    const rotation = widget.config.polygonRotation ?? 0;
    const cx = 100;
    const cy = 100;
    const radius = 88;
    const points = Array.from({ length: sides }, (_, idx) => {
      const angleDeg = -90 + rotation + (360 * idx) / sides;
      const angleRad = (angleDeg * Math.PI) / 180;
      const px = cx + radius * Math.cos(angleRad);
      const py = cy + radius * Math.sin(angleRad);
      return `${px.toFixed(2)},${py.toFixed(2)}`;
    }).join(' ');
    const label = widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || '';

    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="none">
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {label && (
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 text-center"
            style={{
              color: widget.config.textColor ?? theme.primaryColor,
              fontSize: widget.config.fontSize ?? 14,
              fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  if (kind === 'arrow') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 100" className="h-full w-full" preserveAspectRatio="none">
          <polygon
            points="8,35 130,35 130,12 192,50 130,88 130,65 8,65"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (kind === 'badge') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <span
          className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: widget.config.backgroundColor ?? `${accent}18`,
            color: widget.config.textColor ?? accent,
            border: `1px solid ${widget.config.borderColor ?? accent}`,
          }}
        >
          {widget.config.staticText ?? widget.config.title ?? 'Destaque'}
        </span>
      </div>
    );
  }

  const hAlign = widget.config.textAlign ?? 'center';
  const vAlign = widget.config.verticalAlign ?? 'middle';
  return (
    <div
      className="flex h-full w-full p-2"
      style={{
        justifyContent:
          hAlign === 'left' ? 'flex-start' : hAlign === 'right' ? 'flex-end' : 'center',
        alignItems:
          vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center',
        textAlign: hAlign,
        color: widget.config.textColor ?? theme.primaryColor,
        fontSize: widget.config.fontSize ?? 14,
        fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
      }}
    >
      {widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || ''}
    </div>
  );
}

export function prepareSvgMarkup(
  rawSvg: string,
  fit: 'contain' | 'cover' | 'fill',
  overrideColor?: boolean,
  targetColor?: string
): string {
  let clean = rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');

  const preserveAspectRatio =
    fit === 'fill'
      ? 'none'
      : fit === 'cover'
      ? 'xMidYMid slice'
      : 'xMidYMid meet';

  clean = clean.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    const cleanedAttrs = attrs
      .replace(/\s(width|height|preserveAspectRatio)\s*=\s*(['"]).*?\2/gi, '')
      .trim();
    return `<svg ${cleanedAttrs} width="100%" height="100%" preserveAspectRatio="${preserveAspectRatio}">`;
  });

  if (overrideColor && targetColor) {
    clean = clean
      .replace(/fill\s*=\s*(['"])(?!none|transparent)([^'"]*)\1/gi, `fill="${targetColor}"`)
      .replace(/stroke\s*=\s*(['"])(?!none|transparent)([^'"]*)\1/gi, `stroke="${targetColor}"`)
      .replace(
        /<svg\b([^>]*)>/i,
        `<svg$1 style="color:${targetColor};fill:${targetColor};">`
      );
  }

  return clean;
}

export function renderImage(
  widget: BulletinWidget,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const fit = widget.config.imageFit ?? 'contain';
  const { svgContent, imageDataUrl, svgOverrideColor, svgColor } = widget.config;

  if (svgContent) {
    const markup = prepareSvgMarkup(
      svgContent,
      fit,
      svgOverrideColor,
      svgColor ?? theme.primaryColor
    );
    return (
      <div className="flex h-full w-full flex-col">
        <WidgetHeader widget={widget} theme={theme} />
        <div
          className="min-h-0 flex-1 overflow-hidden [&_svg]:h-full [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: markup }}
        />
      </div>
    );
  }

  if (imageDataUrl) {
    return (
      <div className="flex h-full w-full flex-col">
        <WidgetHeader widget={widget} theme={theme} />
        <div className="min-h-0 flex-1 overflow-hidden">
          <img
            src={imageDataUrl}
            alt={widget.name}
            className="h-full w-full"
            style={{ objectFit: fit }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center">
      <p className="text-xs font-medium text-slate-600">
        {mode === 'editor' ? 'Importe PNG, JPEG ou SVG' : 'Sem imagem'}
      </p>
      {mode === 'editor' && (
        <p className="mt-0.5 text-[10px] text-slate-400">
          Use a aba Dados no Inspetor à direita
        </p>
      )}
    </div>
  );
}
