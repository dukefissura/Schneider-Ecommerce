import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';
import { Sheet, SheetContent, SheetTitle } from '@/components/shadcn/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/shadcn/tooltip';
import useIsMobile from '@/utils/useIsMobile';

/*
 * Sidebar do shadcn com duas retiradas de propósito:
 * - o cookie `sidebar_state`: as páginas de LGPD dizem o que o site grava, e
 *   ele não estava lá; o menu já abria sempre expandido;
 * - o atalho Ctrl+B: não está na lista de atalhos do painel e, no navegador,
 *   abre os favoritos.
 * Saíram também as variantes floating e inset e as partes que o painel não usa.
 */
const SidebarContext = createContext(null);

function useSidebar() {
  const contexto = useContext(SidebarContext);
  if (!contexto) throw new Error('useSidebar precisa estar dentro de um SidebarProvider.');
  return contexto;
}

function SidebarProvider({ className, style, children, ...props }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(true);
  const [openMobile, setOpenMobile] = useState(false);
  const gatilhoMobileRef = useRef(null);

  // Sem isto, girar o tablet e voltar reabriria a gaveta sem ninguém pedir.
  useEffect(() => { if (!isMobile) setOpenMobile(false); }, [isMobile]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((aberto) => !aberto);
    else setOpen((aberto) => !aberto);
  }, [isMobile]);

  const valor = useMemo(() => ({
    state: open ? 'expanded' : 'collapsed',
    open,
    isMobile,
    openMobile,
    setOpenMobile,
    toggleSidebar,
    gatilhoMobileRef,
  }), [open, isMobile, openMobile, toggleSidebar]);

  return (
    <SidebarContext.Provider value={valor}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          style={{ '--sidebar-width': 'var(--adm-menu)', '--sidebar-width-icon': 'var(--adm-menu-recolhido)', ...style }}
          className={cn('sh:flex sh:min-h-svh sh:w-full', className)}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}

function Sidebar({ className, children, tituloMobile, ...props }) {
  const { isMobile, state, openMobile, setOpenMobile, gatilhoMobileRef } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          data-sidebar="sidebar"
          data-mobile="true"
          className={cn('sh:w-[min(300px,88vw)] sh:bg-sidebar sh:text-sidebar-foreground', className)}
          // O Radix devolve o foco a quem o tinha antes, e o Safari não foca
          // botão no clique: o foco cairia no body.
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            gatilhoMobileRef.current?.focus();
          }}
          {...props}
        >
          <SheetTitle className="sh:sr-only">{tituloMobile}</SheetTitle>
          {children}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      className="sh:group sh:shrink-0 sh:text-sidebar-foreground"
      data-state={state}
      data-collapsible={state === 'collapsed' ? 'icon' : ''}
      data-slot="sidebar"
    >
      <div
        data-slot="sidebar-gap"
        className="sh:w-(--sidebar-width) sh:transition-[width] sh:duration-200 sh:ease-linear sh:group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
      />
      <div
        data-slot="sidebar-container"
        className={cn(
          'sh:fixed sh:inset-y-0 sh:left-0 sh:z-10 sh:flex sh:h-svh sh:w-(--sidebar-width) sh:flex-col sh:bg-sidebar sh:transition-[width] sh:duration-200 sh:ease-linear sh:group-data-[collapsible=icon]:w-(--sidebar-width-icon)',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </div>
  );
}

function SidebarHeader({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn(
        'sh:flex sh:min-h-(--adm-topbar) sh:shrink-0 sh:items-center sh:justify-between sh:border-b sh:border-foreground sh:pr-2 sh:pl-4 sh:group-data-[collapsible=icon]:justify-center sh:group-data-[collapsible=icon]:p-0',
        className,
      )}
      {...props}
    />
  );
}

// Só a lista rola: "Ver loja" e "Sair" ficam sempre à vista, inclusive na
// gaveta do celular, onde os 15 itens passam da altura da tela.
function SidebarContent({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn('sh:min-h-0 sh:flex-1 sh:overflow-x-hidden sh:overflow-y-auto sh:py-2', className)}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('sh:shrink-0 sh:border-t sh:border-sidebar-border sh:py-2', className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-group"
      className={cn(
        'sh:not-first:mt-2 sh:group-data-[collapsible=icon]:not-first:border-t sh:group-data-[collapsible=icon]:not-first:border-sidebar-border sh:group-data-[collapsible=icon]:not-first:pt-2',
        className,
      )}
      {...props}
    />
  );
}

// --text-secondary dá 5,9:1 sobre --bg-tertiary; --text-tertiary e
// --primary-text não chegam a 4,5:1 neste fundo.
function SidebarGroupLabel({ className, ...props }) {
  return (
    <p
      data-slot="sidebar-group-label"
      className={cn('sh:m-0 sh:px-4 sh:pt-2 sh:pb-1 sh:text-xs sh:font-bold sh:text-sidebar-foreground sh:group-data-[collapsible=icon]:hidden', className)}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }) {
  return <ul data-slot="sidebar-menu" className={cn('sh:m-0 sh:list-none sh:p-0', className)} {...props} />;
}

function SidebarMenuItem({ className, ...props }) {
  return <li data-slot="sidebar-menu-item" className={cn('sh:relative', className)} {...props} />;
}

// Item ativo: uma aba da mesma cor da folha, encostada nela. O estado não
// depende do laranja: fundo, peso e aria-current dizem o mesmo. Recolhido, o
// nome vira sr-only: continua sendo o nome acessível e o tooltip o mostra.
const sidebarMenuButtonVariants = cva(
  'sh:relative sh:flex sh:min-h-(--adm-controle) sh:w-full sh:items-center sh:gap-2 sh:overflow-hidden sh:rounded-none sh:bg-transparent sh:px-4 sh:py-0 sh:text-left sh:text-sm sh:font-medium sh:text-sidebar-foreground sh:no-underline sh:hover:bg-sidebar-accent sh:hover:text-sidebar-accent-foreground sh:focus-visible:outline-2 sh:focus-visible:-outline-offset-2 sh:focus-visible:outline-sidebar-ring sh:data-[active=true]:bg-background sh:data-[active=true]:font-bold sh:data-[active=true]:text-foreground sh:data-[active=true]:before:absolute sh:data-[active=true]:before:inset-y-0 sh:data-[active=true]:before:left-0 sh:data-[active=true]:before:w-[3px] sh:data-[active=true]:before:bg-sidebar-primary sh:group-data-[collapsible=icon]:justify-center sh:group-data-[collapsible=icon]:px-0 sh:[&>span:last-child]:truncate sh:group-data-[collapsible=icon]:[&>span:last-child]:sr-only',
);

function SidebarMenuButton({ asChild = false, isActive = false, tooltip, className, ...props }) {
  const Comp = asChild ? Slot.Root : 'button';
  const { isMobile, state } = useSidebar();

  const botao = (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive}
      aria-current={isActive ? 'page' : undefined}
      className={cn(sidebarMenuButtonVariants(), className)}
      {...props}
    />
  );

  if (!tooltip || isMobile || state !== 'collapsed') return botao;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{botao}</TooltipTrigger>
      <TooltipContent side="right" align="center">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
};
