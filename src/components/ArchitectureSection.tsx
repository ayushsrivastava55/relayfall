import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export const ArchitectureSection = () => {
  const lines = [
    "Deposit collateral from",
    "any chain. Borrow",
    "USDCx on Stacks. Smart",
    "contracts verify cross-",
    "chain state. Oracles",
    "monitor positions.",
    "Bitcoin secures all."
  ];

  return (
    <section className="py-40 bg-background relative overflow-hidden">
      <motion.span
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="container mx-auto px-6 text-muted-foreground text-sm uppercase tracking-[0.3em] mb-12 block font-medium"
      >
        Behind the Protocol
      </motion.span>

      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row gap-16 items-start">
          {/* Left - Text */}
          <div className="flex-1">
            {lines.map((line, index) => (
              <div key={index} className="overflow-hidden">
                <motion.span
                  initial={{ y: 60, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ 
                    duration: 0.6, 
                    delay: 0.08 * index,
                    ease: [0.22, 1, 0.36, 1]
                  }}
                  className="text-2xl md:text-4xl lg:text-5xl font-bold leading-[1.1] block"
                >
                  {line}
                </motion.span>
              </div>
            ))}
          </div>

          {/* Right - Architecture Diagram */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 w-full"
          >
            <div className="bg-card border border-border p-8 md:p-10">
              <h3 className="text-lg md:text-xl font-bold mb-10 text-primary tracking-wide">
                RelayFall Protocol Architecture
              </h3>
              
              <div className="space-y-8">
                {/* Bridge connection */}
                <motion.div 
                  className="flex items-center gap-4"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 }}
                >
                  <div className="w-4 h-4 bg-primary rounded-full animate-pulse" />
                  <div className="flex-1 h-px bg-gradient-to-r from-primary/60 to-transparent" />
                  <span className="text-sm text-muted-foreground font-medium">Cross-Chain Bridges</span>
                </motion.div>

                {/* Components grid */}
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { title: "Collateral Vaults", desc: "Multi-chain asset custody" },
                    { title: "Price Oracles", desc: "Real-time asset pricing" },
                    { title: "Lending Pool", desc: "USDCx liquidity reserves" },
                    { title: "Smart Contracts", desc: "Core protocol logic" },
                  ].map((item, index) => (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.6 + index * 0.1 }}
                      whileHover={{ scale: 1.02, borderColor: "hsl(330, 86%, 65%)" }}
                      className="bg-background/60 p-5 border border-border transition-all duration-300"
                    >
                      <span className="text-sm font-bold text-foreground block mb-1">{item.title}</span>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Bitcoin layer */}
                <motion.div 
                  className="flex items-center gap-4"
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.9 }}
                >
                  <span className="text-sm text-muted-foreground font-medium">Bitcoin L1 Security</span>
                  <div className="flex-1 h-px bg-gradient-to-l from-primary/60 to-transparent" />
                  <div className="w-4 h-4 bg-primary rounded-full animate-pulse" />
                </motion.div>
              </div>

              <Button variant="outline" size="sm" className="mt-10">
                Read Docs
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
