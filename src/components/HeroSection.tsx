import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";

export const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
      {/* Top decorations */}
      <div className="absolute top-0 left-0 right-0 h-10 bg-primary" />
      <svg className="absolute top-0 left-0 h-[180px] w-[400px]" viewBox="0 0 400 180" preserveAspectRatio="xMinYMin slice">
        <path d="M0,0 L0,180 Q100,150 200,100 Q300,50 400,30 L400,0 Z" fill="hsl(330, 86%, 65%)" />
        <path d="M0,40 Q80,80 150,70 Q220,60 280,100 L0,100 Z" fill="hsl(20, 20%, 9%)" />
      </svg>
      <svg className="absolute top-0 right-0 h-[180px] w-[400px]" viewBox="0 0 400 180" preserveAspectRatio="xMaxYMin slice">
        <path d="M400,0 L400,180 Q300,150 200,100 Q100,50 0,30 L0,0 Z" fill="hsl(330, 86%, 65%)" />
        <path d="M400,40 Q320,80 250,70 Q180,60 120,100 L400,100 Z" fill="hsl(20, 20%, 9%)" />
      </svg>

      {/* Bottom decorations */}
      <svg className="absolute bottom-0 left-0 h-[200px] w-[450px]" viewBox="0 0 450 200" preserveAspectRatio="xMinYMax slice">
        <path d="M0,200 L0,20 Q100,50 200,100 Q300,150 450,170 L450,200 Z" fill="hsl(330, 86%, 65%)" />
        <path d="M0,150 Q100,180 200,120 Q300,80 400,140 L400,200 L0,200 Z" fill="hsl(20, 20%, 9%)" />
      </svg>
      <svg className="absolute bottom-0 right-0 h-[200px] w-[450px]" viewBox="0 0 450 200" preserveAspectRatio="xMaxYMax slice">
        <path d="M450,200 L450,20 Q350,50 250,100 Q150,150 0,170 L0,200 Z" fill="hsl(330, 86%, 65%)" />
        <path d="M450,150 Q350,180 250,120 Q150,80 50,140 L50,200 L450,200 Z" fill="hsl(20, 20%, 9%)" />
      </svg>
      {/* Center ellipse */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[80px] bg-primary" style={{ borderRadius: "50% 50% 0 0" }} />
      
      <div className="container mx-auto px-6 text-center z-10">
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold leading-[0.95] tracking-tight"
        >
          Borrow USDCx,
        </motion.h1>
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold leading-[0.95] tracking-tight"
        >
          Collateralize
        </motion.h1>
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold leading-[0.95] tracking-tight mb-10"
        >
          Anywhere.
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex justify-center"
        >
          <Link to="/app/borrow">
            <Button variant="hero" size="lg" className="group">
              <span>Start Borrowing</span>
              <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Hexagon scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, y: [0, 8, 0] }}
        transition={{ opacity: { duration: 0.5, delay: 0.5 }, y: { duration: 2, repeat: Infinity } }}
        className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 cursor-pointer"
      >
        <svg width="56" height="64" viewBox="0 0 56 64" className="drop-shadow-lg">
          <polygon points="28,0 56,16 56,48 28,64 0,48 0,16" fill="hsl(20, 15%, 85%)" />
        </svg>
        <ChevronDown className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 text-background" />
      </motion.div>
    </section>
  );
};
