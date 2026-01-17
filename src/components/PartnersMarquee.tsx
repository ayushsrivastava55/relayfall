import { motion } from "framer-motion";

const partners = [
  "Bitcoin", "Ethereum", "Solana", "Polygon", "Avalanche", "BNB Chain", "Arbitrum", "Optimism"
];

export const PartnersMarquee = () => {
  return (
    <section className="py-20 border-y border-border overflow-hidden bg-background">
      <motion.div 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="mb-10 text-center"
      >
        <span className="text-muted-foreground text-sm uppercase tracking-[0.3em] font-medium">
          Supported Collateral Chains
        </span>
      </motion.div>
      
      <div className="relative flex overflow-hidden">
        {/* Gradient masks */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-background to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-background to-transparent z-10" />
        
        <motion.div
          animate={{ x: [0, -1920] }}
          transition={{
            x: {
              repeat: Infinity,
              repeatType: "loop",
              duration: 25,
              ease: "linear",
            },
          }}
          className="flex gap-20 whitespace-nowrap"
        >
          {[...partners, ...partners, ...partners, ...partners].map((partner, index) => (
            <motion.span
              key={index}
              className="text-3xl md:text-4xl font-bold text-foreground/30 hover:text-foreground transition-colors duration-300 cursor-default"
              whileHover={{ scale: 1.05 }}
            >
              {partner}
            </motion.span>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
